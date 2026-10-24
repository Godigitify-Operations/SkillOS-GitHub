namespace SkillOS.Services.Notifications.Models;

/// <summary>
/// The outcome of one <c>SendAsync</c>, across every channel it touched.
/// </summary>
public class NotificationResult
{
    public Guid GroupId { get; init; }

    /// <summary>
    /// True when at least one channel actually delivered.
    ///
    /// ANY, not ALL, and the choice is deliberate: the point of multi-channel is redundancy, so a
    /// notification that reached the inbox but not the phone did its job. Requiring all would make
    /// a disabled SMS provider turn every send into a failure. Read
    /// <see cref="ChannelResults"/> when you need to know which ones landed.
    /// </summary>
    public bool IsSuccess { get; init; }

    /// <summary>Set only when the send failed before any channel ran — unknown template, unknown user.</summary>
    public string? ErrorMessage { get; init; }

    public IReadOnlyList<ChannelDeliveryResult> ChannelResults { get; init; } = [];

    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;

    public static NotificationResult Success(Guid groupId, IReadOnlyList<ChannelDeliveryResult> results) =>
        new() { GroupId = groupId, IsSuccess = results.Any(r => r.IsSuccess), ChannelResults = results };

    public static NotificationResult Failure(Guid groupId, string errorMessage) =>
        new() { GroupId = groupId, IsSuccess = false, ErrorMessage = errorMessage };
}
