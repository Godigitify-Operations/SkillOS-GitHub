using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>
/// SMS — registered but disabled, so asking for it is a reported skip. Needs an operator client and
/// a sender id; DLT rules mean only ProviderTemplateId plus values cross the wire.
/// </summary>
public class SmsChannel : INotificationChannel
{
    public NotificationChannel ChannelType => NotificationChannel.Sms;

    /// <summary>Hard false until there is an operator client.</summary>
    public bool IsEnabled => false;

    public bool CanReach(RecipientInfo recipient) => !string.IsNullOrWhiteSpace(recipient.Phone);

    public Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        return Task.FromResult(
            ChannelDeliveryResult.Skipped(ChannelType, "No SMS provider is configured."));
    }
}
