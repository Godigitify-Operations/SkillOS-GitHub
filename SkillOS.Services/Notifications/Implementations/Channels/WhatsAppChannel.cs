using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>
/// WhatsApp — registered, with no Business API account behind it yet. Same shape and same reasoning
/// as <see cref="SmsChannel"/>.
///
/// Its own extra constraint when it does arrive: WhatsApp only permits a pre-approved template
/// outside a 24-hour window that the USER opens by messaging first. So a notification the learner
/// did not ask for must be a registered template, which is what
/// <c>NotificationTemplate.WhatsAppProviderTemplateId</c> and <c>IsWhatsAppApproved</c> already
/// carry.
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
