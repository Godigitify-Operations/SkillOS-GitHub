using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>
/// One way of delivering a message. Implement this and the channel is live — Scrutor registers
/// every class in an <c>Implementations</c> namespace against the interfaces it implements, and the
/// orchestrator takes <c>IEnumerable&lt;INotificationChannel&gt;</c>, so there is no list to add
/// yourself to and no switch statement to extend.
///
/// Implementations must not throw. Return a failed <see cref="ChannelDeliveryResult"/> instead —
/// the orchestrator does catch, but a channel that reports its own failure can say something
/// useful about it, where a caught exception is just a stack trace.
/// </summary>
public interface INotificationChannel
{
    NotificationChannel ChannelType { get; }

    /// <summary>
    /// Whether this channel has what it needs to send — credentials, configuration, a provider.
    ///
    /// Checked before delivery, so an unconfigured channel is SKIPPED rather than attempted and
    /// failed. That distinction is what keeps "WhatsApp isn't set up yet" out of the error logs
    /// while leaving a real WhatsApp outage visible in them.
    /// </summary>
    bool IsEnabled { get; }

    Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Whether this recipient is reachable here at all — email wants an address, SMS wants a
    /// number. Separate from <see cref="IsEnabled"/>: that asks about the channel, this asks about
    /// the person.
    /// </summary>
    bool CanReach(RecipientInfo recipient);
}
