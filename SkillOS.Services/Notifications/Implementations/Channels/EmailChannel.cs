using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>
/// Email delivery.
///
/// Thin on purpose: everything specific to a provider lives behind <see cref="IEmailSender"/> —
/// Azure Communication Services today — so this file would not change if the provider did. What it
/// owns is the channel contract: when to skip, what a failure looks like, and never throwing.
/// </summary>
public class EmailChannel : INotificationChannel
{
    private readonly IEmailSender _sender;
    private readonly ILogger<EmailChannel> _logger;

    public EmailChannel(IEmailSender sender, ILogger<EmailChannel> logger)
    {
        _sender = sender;
        _logger = logger;
    }

    public NotificationChannel ChannelType => NotificationChannel.Email;

    /// <summary>Follows the provider. No ACS connection string means the channel reports itself off.</summary>
    public bool IsEnabled => _sender.IsConfigured;

    public bool CanReach(RecipientInfo recipient) => !string.IsNullOrWhiteSpace(recipient.Email);

    public async Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            // A subject is required by the protocol, not optional. Falling back to the template key
            // is ugly but arrives; sending an empty subject looks like spam to every filter.
            var subject = string.IsNullOrWhiteSpace(request.Subject)
                ? request.TemplateKey ?? "SkillOS"
                : request.Subject;

            var messageId = await _sender.SendAsync(
                request.Recipient.Email!,
                request.Recipient.DisplayName,
                subject,
                request.Content,
                cancellationToken: cancellationToken);

            return ChannelDeliveryResult.Success(ChannelType, messageId);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            // Caught here rather than left to the orchestrator, so the log line names the recipient
            // and the template — which is what you need to answer "why didn't this person get it".
            _logger.LogError(ex, "Email delivery failed for {TemplateKey} to user {UserId}.",
                request.TemplateKey, request.Recipient.UserId);

            return ChannelDeliveryResult.Failure(ChannelType, ex.Message, ex.GetType().Name);
        }
    }
}
