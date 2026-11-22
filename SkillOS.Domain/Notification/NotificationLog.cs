using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Notification;

/// <summary>
/// One delivery attempt on one channel to one person — a multi-channel send writes one row per
/// channel, sharing <see cref="GroupId"/>. InApp rows are the in-app inbox itself.
/// </summary>
[Table("tbl_notification_logs")]
public class NotificationLog : AuditableGuidBase
{
    public Guid GroupId { get; set; }

    public Guid UserId { get; set; }
    public User.User? User { get; set; }

    public NotificationChannel Channel { get; set; }

    public NotificationStatus Status { get; set; } = NotificationStatus.Pending;

    public NotificationPriority Priority { get; set; } = NotificationPriority.Normal;

    /// <summary>A string, not a foreign key, so history survives a template being renamed or deleted.</summary>
    public string? TemplateKey { get; set; }

    /// <summary>Rendered text as sent, so history stays true after a template edit.</summary>
    public string? Title { get; set; }

    public string? Message { get; set; }

    /// <summary>In-app only.</summary>
    public bool IsRead { get; set; }

    public DateTime? ReadAt { get; set; }

    /// <summary>jsonb: where the app goes on click, plus any ids that screen needs.</summary>
    public Dictionary<string, string>? Data { get; set; }

    public string? ExternalMessageId { get; set; }

    public string? ErrorCode { get; set; }
    public string? ErrorMessage { get; set; }

    public DateTime? DeliveredAt { get; set; }

    public string? CorrelationId { get; set; }
}
