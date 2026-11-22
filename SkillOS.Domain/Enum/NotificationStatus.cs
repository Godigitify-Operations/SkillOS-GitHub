namespace SkillOS.Domain.Enum;

/// <summary>
/// Delivery state on one channel. Persisted — do not renumber. Sent means a provider accepted it,
/// not that it arrived; Delivered and Read only come later, and not from every channel.
/// </summary>
public enum NotificationStatus
{
    Pending = 0,

    Sent = 1,

    Delivered = 2,

    Read = 3,
    Failed = 4,
    Cancelled = 5,
}
