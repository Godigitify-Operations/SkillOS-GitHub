namespace SkillOS.Services.Notifications.Models;

public class NotificationResult
{
    public Guid GroupId { get; init; }

    /// <summary>True when at least one channel delivered. Check ChannelResults for which.</summary>
    public bool IsSuccess { get; init; }

    /// <summary>Set only when the send failed before any channel ran.</summary>
    public string? ErrorMessage { get; init; }

    public IReadOnlyList<ChannelDeliveryResult> ChannelResults { get; init; } = [];

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;

    public static NotificationResult Success(Guid groupId, IReadOnlyList<ChannelDeliveryResult> results) =>
        new() { GroupId = groupId, IsSuccess = results.Any(r => r.IsSuccess), ChannelResults = results };

    public static NotificationResult Failure(Guid groupId, string errorMessage) =>
        new() { GroupId = groupId, IsSuccess = false, ErrorMessage = errorMessage };
}
