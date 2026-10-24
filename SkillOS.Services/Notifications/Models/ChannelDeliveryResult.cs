using SkillOS.Domain.Enum;

namespace SkillOS.Services.Notifications.Models;

/// <summary>
/// What happened on one channel. Never thrown — always returned.
///
/// A channel failing is an outcome, not an exception: if SMS is down, the email that also went out
/// still matters, and an exception escaping one channel would abandon the others. The orchestrator
/// catches anything a channel throws and converts it here, so a caller always gets one result per
/// attempted channel and can see exactly which ones landed.
/// </summary>
public record ChannelDeliveryResult
{
    public NotificationChannel Channel { get; init; }

    /// <summary>
    /// What was actually sent on this channel, so the history row records the message the recipient
    /// received rather than the template it came from. Templates get edited; a log that stores the
    /// key alone can no longer answer "what did we tell them".
    ///
    /// Filled by the orchestrator rather than by the channel — it is the same rendered content the
    /// channel was handed, and asking every implementation to echo it back is a rule each new
    /// channel could forget.
    /// </summary>
    public string? Content { get; init; }

    public string? Title { get; init; }

    /// <summary>
    /// A provider accepted it. NOT proof it arrived — see <c>NotificationStatus.Sent</c> versus
    /// <c>Delivered</c>.
    /// </summary>
    public bool IsSuccess { get; init; }

    /// <summary>Whether this channel was skipped rather than attempted — see the factory below.</summary>
    public bool IsSkipped { get; init; }

    /// <summary>The provider's handle for the message, for chasing a delivery later.</summary>
    public string? MessageId { get; init; }

    public string? ErrorCode { get; init; }
    public string? ErrorMessage { get; init; }
    public DateTime? SentAt { get; init; }

    public static ChannelDeliveryResult Success(NotificationChannel channel, string? messageId = null) =>
        new() { Channel = channel, IsSuccess = true, MessageId = messageId, SentAt = DateTime.UtcNow };

    public static ChannelDeliveryResult Failure(NotificationChannel channel, string errorMessage, string? errorCode = null) =>
        new() { Channel = channel, IsSuccess = false, ErrorMessage = errorMessage, ErrorCode = errorCode };

    /// <summary>
    /// Never attempted, and that is fine — no template body for this channel, the user opted out,
    /// or no provider is configured.
    ///
    /// Distinct from <see cref="Failure"/> on purpose. Both are "did not send", but a failure is
    /// something to investigate and alert on, while a skip is the system working as configured.
    /// Collapsing them means either drowning in alerts about SMS being switched off, or missing a
    /// real outage in the noise.
    /// </summary>
    public static ChannelDeliveryResult Skipped(NotificationChannel channel, string reason) =>
        new() { Channel = channel, IsSuccess = false, IsSkipped = true, ErrorMessage = reason };
}
