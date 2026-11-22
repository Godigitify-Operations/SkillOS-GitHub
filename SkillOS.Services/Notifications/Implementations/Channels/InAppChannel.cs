using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>
/// In-app inbox. Nothing to deliver: the NotificationLog row the hub writes is the message. Live
/// delivery (SignalR) would go here.
/// </summary>
public class InAppChannel : INotificationChannel
{
    public NotificationChannel ChannelType => NotificationChannel.InApp;

    public bool IsEnabled => true;

    public bool CanReach(RecipientInfo recipient) => recipient.UserId != Guid.Empty;

    public Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        // The GroupId doubles as the message id.
        return Task.FromResult(ChannelDeliveryResult.Success(ChannelType, request.GroupId.ToString()));
    }
}
