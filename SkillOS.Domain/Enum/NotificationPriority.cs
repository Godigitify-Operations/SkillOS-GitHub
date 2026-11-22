namespace SkillOS.Domain.Enum;

/// <summary>Persisted on NotificationLog — do not renumber. Nothing branches on it yet.</summary>
public enum NotificationPriority
{
    Low = 0,
    Normal = 1,
    High = 2,

    /// <summary>Should bypass channel preferences. Security and account access only.</summary>
    Urgent = 3,
}
