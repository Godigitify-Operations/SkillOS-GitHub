using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>
/// Renders once and delivers to every channel in parallel. Each channel is isolated: an exception
/// becomes that channel's failed result.
/// </summary>
public class NotificationChannelOrchestrator : INotificationChannelOrchestrator
{
    private readonly IEnumerable<INotificationChannel> _channels;
    private readonly INotificationTemplateService _templates;
    private readonly ILogger<NotificationChannelOrchestrator> _logger;

    public NotificationChannelOrchestrator(
        IEnumerable<INotificationChannel> channels,
        INotificationTemplateService templates,
        ILogger<NotificationChannelOrchestrator> logger)
    {
        _channels = channels;
        _templates = templates;
        _logger = logger;
    }

    public async Task<IReadOnlyList<ChannelDeliveryResult>> DeliverAsync(
        NotificationRequest request,
        RecipientInfo recipient,
        Guid groupId,
        CancellationToken cancellationToken = default)
    {
        var rendered = await _templates.RenderForChannelsAsync(
            request.TemplateKey, request.Channels, request.Placeholders, cancellationToken);

        var requested = NotificationTemplateService.Expand(request.Channels).ToHashSet();
        var results = new List<ChannelDeliveryResult>();

        // A channel with no implementation is reported, not silently dropped.
        var implemented = _channels.Select(c => c.ChannelType).ToHashSet();
        foreach (var missing in requested.Where(c => !implemented.Contains(c)))
        {
            results.Add(ChannelDeliveryResult.Skipped(missing, "No channel implementation is registered."));
        }

        var attempts = _channels
            .Where(c => requested.Contains(c.ChannelType))
            .Select(channel => DeliverOneAsync(channel, request, recipient, groupId, rendered, cancellationToken));

        results.AddRange(await Task.WhenAll(attempts));

        var sent = results.Count(r => r.IsSuccess);
        var skipped = results.Count(r => r.IsSkipped);
        var failed = results.Count(r => !r.IsSuccess && !r.IsSkipped);

        var level = failed > 0 ? LogLevel.Warning : LogLevel.Information;
        _logger.Log(level,
            "Notification {GroupId} ({TemplateKey}): {Sent} sent, {Failed} failed, {Skipped} skipped.",
            groupId, request.TemplateKey, sent, failed, skipped);

        return results;
    }

    private async Task<ChannelDeliveryResult> DeliverOneAsync(
        INotificationChannel channel,
        NotificationRequest request,
        RecipientInfo recipient,
        Guid groupId,
        IReadOnlyDictionary<NotificationChannel, RenderedTemplate> rendered,
        CancellationToken cancellationToken)
    {
        var type = channel.ChannelType;

        try
        {
            // Each reason not to send is a skip, not a failure — an unconfigured provider is not an outage.

            if (!channel.IsEnabled)
            {
                return ChannelDeliveryResult.Skipped(type, "Channel is not configured.");
            }

            if (!channel.CanReach(recipient))
            {
                return ChannelDeliveryResult.Skipped(type, "Recipient has no address for this channel.");
            }

            if (!rendered.TryGetValue(type, out var content))
            {
                return ChannelDeliveryResult.Skipped(type, "Template has no content for this channel.");
            }

            // A template that exists but failed to render is a real defect: failure, not skip.
            if (!content.IsSuccess)
            {
                return ChannelDeliveryResult.Failure(type, content.ErrorMessage ?? "Template rendering failed.");
            }

            var providerTemplateId = await _templates.GetProviderTemplateIdAsync(
                request.TemplateKey, type, cancellationToken);

            var result = await channel.SendAsync(new ChannelNotificationRequest
            {
                GroupId = groupId,
                Recipient = recipient,
                Priority = request.Priority,
                TemplateKey = request.TemplateKey,
                Content = content.Content!,
                Subject = content.Subject,
                Title = content.Title,
                Data = request.Data,
                ProviderTemplateId = providerTemplateId,
                Placeholders = request.Placeholders,
                CorrelationId = request.CorrelationId,
            }, cancellationToken);

            return result with { Content = content.Content, Title = content.Title };
        }
        catch (OperationCanceledException)
        {
            // Cancellation is rethrown so WhenAll cancels instead of reporting fake failures.
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Channel {Channel} threw while delivering {GroupId}.", type, groupId);
            return ChannelDeliveryResult.Failure(type, ex.Message);
        }
    }
}
