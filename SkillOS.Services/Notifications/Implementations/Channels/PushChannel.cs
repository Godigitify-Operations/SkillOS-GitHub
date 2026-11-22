using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>Push — registered but disabled: no FCM/APNs credentials and no device-token table yet.</summary>
public class PushChannel : INotificationChannel
{
    public NotificationChannel ChannelType => NotificationChannel.Push;

    public bool IsEnabled => false;

    public bool CanReach(RecipientInfo recipient) => false;

    public Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        return Task.FromResult(
            ChannelDeliveryResult.Skipped(ChannelType, "No push provider is configured."));
    }
}
