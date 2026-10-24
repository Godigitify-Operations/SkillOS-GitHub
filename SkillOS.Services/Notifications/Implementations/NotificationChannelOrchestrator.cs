using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>
/// Renders once, then delivers to every requested channel at the same time.
///
/// The single-message-many-channels behaviour lives here. Two properties matter:
///
/// **Parallel.** Channels are independent network calls to unrelated providers. Sequentially, one
/// send costs the sum of every provider's latency and a slow SMS gateway delays the email that was
/// already ready.
///
/// **Isolated.** Every channel is wrapped, and a thrown exception becomes that channel's failed
/// result. One provider being down must not stop the others, and must not fail the send as a whole.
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
        // Rendered once, for every channel, from one set of values — this is the step that makes
        // the email and the SMS say the same thing without anyone writing it twice.
        var rendered = await _templates.RenderForChannelsAsync(
            request.TemplateKey, request.Channels, request.Placeholders, cancellationToken);

        var requested = NotificationTemplateService.Expand(request.Channels).ToHashSet();
        var results = new List<ChannelDeliveryResult>();

        // A channel with no registered implementation is reported rather than silently dropped.
        // Otherwise asking for Push before anyone wrote a PushChannel returns a cheerful success
        // with four results instead of five, and nobody notices the fifth is missing.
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

        // One line per notification rather than one per channel. Logged at Warning when something
        // genuinely failed, so a provider outage surfaces without every routine send being noise.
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
            // The three reasons not to send, checked cheapest-first and each reported distinctly.
            // Every one of them is a skip rather than a failure: none is a fault, and treating them
            // as failures makes an unconfigured provider look like an outage.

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

            // Present but unsuccessful is the one genuine fault here: the template exists and is
            // broken. Somebody has to fix it, so it is a failure and not a skip.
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

            // Attach what was sent, so the history row records the message rather than just the
            // template key it came from. Done here rather than inside each channel: it is the same
            // content the channel was handed a moment ago, and making every implementation echo it
            // back is a rule the next one would forget.
            return result with { Content = content.Content, Title = content.Title };
        }
        catch (OperationCanceledException)
        {
            // Shutdown or an abandoned request, not a delivery problem. Rethrown so Task.WhenAll
            // cancels rather than reporting a fake failure for every channel.
            throw;
        }
        catch (Exception ex)
        {
            // The isolation boundary. A channel that throws costs itself and nothing else.
            _logger.LogError(ex, "Channel {Channel} threw while delivering {GroupId}.", type, groupId);
            return ChannelDeliveryResult.Failure(type, ex.Message);
        }
    }
}
