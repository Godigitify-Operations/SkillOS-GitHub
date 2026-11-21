using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>
/// WhatsApp — registered but disabled, like <see cref="SmsChannel"/>. Outside the 24-hour user
/// window only pre-approved templates may be sent.
/// </summary>
public class WhatsAppChannel : INotificationChannel
{
    public NotificationChannel ChannelType => NotificationChannel.WhatsApp;

    public bool IsEnabled => false;

    public bool CanReach(RecipientInfo recipient) => !string.IsNullOrWhiteSpace(recipient.Phone);

    public Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        return Task.FromResult(
            ChannelDeliveryResult.Skipped(ChannelType, "No WhatsApp provider is configured."));
    }
}
