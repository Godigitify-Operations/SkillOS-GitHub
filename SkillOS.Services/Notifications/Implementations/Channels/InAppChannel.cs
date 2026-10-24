using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>
/// The in-app inbox.
///
/// The odd one out, and deliberately almost empty: there is no provider to call, because the
/// message IS the <c>NotificationLog</c> row the hub writes after every send. Delivery here means
/// "it will appear when the app next asks", which has already happened by the time this returns.
///
/// So this exists to say "yes, count me", not to do work. Removing it and special-casing InApp in
/// the orchestrator would be shorter and worse — the orchestrator would then know about one
/// specific channel, which is exactly the coupling the interface exists to prevent.
///
/// When live delivery arrives (SignalR, a websocket push to an open tab), it goes here, and nothing
/// else changes.
/// </summary>
public class InAppChannel : INotificationChannel
{
    public NotificationChannel ChannelType => NotificationChannel.InApp;

    /// <summary>Always. It needs no configuration, which is why it is the one channel that cannot be misconfigured.</summary>
    public bool IsEnabled => true;

    /// <summary>Every user has an inbox by virtue of having an account.</summary>
    public bool CanReach(RecipientInfo recipient) => recipient.UserId != Guid.Empty;

    public Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        // The GroupId doubles as the message id: it is what a client would quote when asking about
        // a specific notification, and there is no external system to get an id from.
        return Task.FromResult(ChannelDeliveryResult.Success(ChannelType, request.GroupId.ToString()));
    }
}
