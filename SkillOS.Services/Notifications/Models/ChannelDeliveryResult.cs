using SkillOS.Domain.Enum;

namespace SkillOS.Services.Notifications.Models;

/// <summary>One channel's outcome. Returned, never thrown.</summary>
public record ChannelDeliveryResult
{
    public NotificationChannel Channel { get; init; }

    /// <summary>The content actually sent, filled by the orchestrator for the history row.</summary>
    public string? Content { get; init; }

    public string? Title { get; init; }

    /// <summary>A provider accepted it — not proof it arrived.</summary>
    public bool IsSuccess { get; init; }

    public bool IsSkipped { get; init; }

    public string? MessageId { get; init; }

    public string? ErrorCode { get; init; }
    public string? ErrorMessage { get; init; }
    public DateTime? SentAt { get; init; }

    public static ChannelDeliveryResult Success(NotificationChannel channel, string? messageId = null) =>
        new() { Channel = channel, IsSuccess = true, MessageId = messageId, SentAt = DateTime.UtcNow };

    public static ChannelDeliveryResult Failure(NotificationChannel channel, string errorMessage, string? errorCode = null) =>
        new() { Channel = channel, IsSuccess = false, ErrorMessage = errorMessage, ErrorCode = errorCode };

    /// <summary>
    /// Not attempted: no body, opted out, or no provider. Kept distinct from <see cref="Failure"/>,
    /// which is something to investigate.
    /// </summary>
    public static ChannelDeliveryResult Skipped(NotificationChannel channel, string reason) =>
        new() { Channel = channel, IsSuccess = false, IsSkipped = true, ErrorMessage = reason };
}
