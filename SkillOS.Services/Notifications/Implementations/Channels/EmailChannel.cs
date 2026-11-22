using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>Email channel. Provider specifics live behind <see cref="IEmailSender"/>.</summary>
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

    public bool IsEnabled => _sender.IsConfigured;

    public bool CanReach(RecipientInfo recipient) => !string.IsNullOrWhiteSpace(recipient.Email);

    public async Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            // An empty subject looks like spam; fall back to the template key.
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
            _logger.LogError(ex, "Email delivery failed for {TemplateKey} to user {UserId}.",
                request.TemplateKey, request.Recipient.UserId);

            return ChannelDeliveryResult.Failure(ChannelType, ex.Message, ex.GetType().Name);
        }
    }
}
