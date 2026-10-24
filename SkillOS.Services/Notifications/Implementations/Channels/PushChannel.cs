using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>
/// Push — registered, with no FCM or APNs credentials behind it yet.
///
/// Further off than SMS and WhatsApp, because push needs something the others do not: a per-device
/// token, obtained by an app the user has installed and granted permission. There is no mobile app
/// and no device-token table, so <see cref="CanReach"/> can only ever answer false today. It is
/// written honestly rather than optimistically — a channel that claims it can reach someone and
/// then cannot is worse than one that says so up front.
/// </summary>
public class PushChannel : INotificationChannel
{
    public NotificationChannel ChannelType => NotificationChannel.Push;

    public bool IsEnabled => false;

    /// <summary>
    /// Always false: reachability here means "has a registered device token", and there is nowhere
    /// to store one yet. When device registration exists, this becomes a lookup and the rest of
    /// this file grows a client.
    /// </summary>
    public bool CanReach(RecipientInfo recipient) => false;

    public Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        return Task.FromResult(
            ChannelDeliveryResult.Skipped(ChannelType, "No push provider is configured."));
    }
}
