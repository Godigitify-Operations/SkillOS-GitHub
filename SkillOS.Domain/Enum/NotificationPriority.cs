namespace SkillOS.Domain.Enum;

/// <summary>
/// How urgent a notification is. Persisted on <c>NotificationLog</c> — do not renumber.
///
/// Nothing in the pipeline branches on this yet; it is recorded so that queueing, throttling and
/// quiet-hours rules have something to sort by when they arrive, rather than needing a migration
/// and a backfill of every historical row at that point.
/// </summary>
public enum NotificationPriority
{
    Low = 0,
    Normal = 1,
    High = 2,

    /// <summary>Should ignore a user's channel preferences. Reserve for security and account access.</summary>
    Urgent = 3,
}
