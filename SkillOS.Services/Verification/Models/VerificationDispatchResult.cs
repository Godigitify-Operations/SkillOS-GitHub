namespace SkillOS.Services.Verification.Models;

/// <summary>
/// Sent, failed, or unavailable. Unavailable reaches the user as its own answer, since a
/// verification has only one channel.
/// </summary>
public class VerificationDispatchResult
{
    public bool IsDelivered { get; init; }

    /// <summary>False when nothing is configured for the channel; retrying won't help.</summary>
    public bool IsChannelAvailable { get; init; } = true;

    /// <summary>Never contains the code.</summary>
    public string? Reason { get; init; }

    public string? MessageId { get; init; }

    public static VerificationDispatchResult Delivered(string? messageId = null) =>
        new() { IsDelivered = true, MessageId = messageId };

    public static VerificationDispatchResult ChannelUnavailable(string reason) =>
        new() { IsDelivered = false, IsChannelAvailable = false, Reason = reason };

    public static VerificationDispatchResult Failed(string reason) =>
        new() { IsDelivered = false, Reason = reason };
}
