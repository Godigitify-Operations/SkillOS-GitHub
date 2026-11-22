using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>
/// A delivery channel. Any class in an Implementations namespace is picked up automatically.
/// Must not throw — return a failed <see cref="ChannelDeliveryResult"/>.
/// </summary>
public interface INotificationChannel
{
    NotificationChannel ChannelType { get; }

    /// <summary>False skips the channel instead of attempting and failing it.</summary>
    bool IsEnabled { get; }

    Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default);

    /// <summary>Whether this recipient has an address on this channel.</summary>
    bool CanReach(RecipientInfo recipient);
}
