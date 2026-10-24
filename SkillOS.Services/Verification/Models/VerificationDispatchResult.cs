namespace SkillOS.Services.Verification.Models;

/// <summary>
/// What happened when a code was handed to a transport.
///
/// Three outcomes rather than two, for the same reason <c>ChannelDeliveryResult</c> has three: a
/// channel that is switched off is not a fault. The difference here is that the caller cannot
/// shrug it off the way a notification can — a notification succeeds if ANY channel lands, but
/// there is only one channel for a given verification, so an unavailable channel has to reach the
/// user as a distinct answer ("we can't verify phones yet") rather than as "something went wrong".
/// </summary>
public class VerificationDispatchResult
{
    public bool IsDelivered { get; init; }

    /// <summary>
    /// False when nothing is wired up for this channel at all — no SMS operator, no ACS connection
    /// string. Distinct from a failure because retrying will not help and nobody should be paged.
    /// </summary>
    public bool IsChannelAvailable { get; init; } = true;

    /// <summary>For logs and for the error message. Never shown with the code in it.</summary>
    public string? Reason { get; init; }

    /// <summary>The transport's id for the message, where it gives one. Only handle for tracing a send.</summary>
    public string? MessageId { get; init; }

    public static VerificationDispatchResult Delivered(string? messageId = null) =>
        new() { IsDelivered = true, MessageId = messageId };

    public static VerificationDispatchResult ChannelUnavailable(string reason) =>
        new() { IsDelivered = false, IsChannelAvailable = false, Reason = reason };

    public static VerificationDispatchResult Failed(string reason) =>
        new() { IsDelivered = false, Reason = reason };
}
