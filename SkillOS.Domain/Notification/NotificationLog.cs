using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Notification;

/// <summary>
/// One delivery attempt, on one channel, to one person.
///
/// **One row per channel, not per notification.** A single request that goes out by email and in
/// the app writes two rows sharing a <see cref="GroupId"/>. That is deliberate: each channel
/// succeeds or fails on its own and carries its own provider id, its own error and its own
/// timestamps, and a single row with five nullable status columns cannot represent "email
/// delivered, SMS rejected" without lying about one of them. Group by <see cref="GroupId"/> to
/// answer "did this notification reach them at all".
///
/// This is also the in-app inbox. An InApp row IS the notification the user sees — there is no
/// second table — which is why <see cref="IsRead"/> and <see cref="ReadAt"/> live here.
/// </summary>
[Table("tbl_notification_logs")]
public class NotificationLog : AuditableGuidBase
{
    /// <summary>
    /// Shared by every row of one send, so the fan-out can be reassembled. Not a foreign key —
    /// there is no parent row, because there is no per-notification state that isn't per-channel.
    /// </summary>
    public Guid GroupId { get; set; }

    public Guid UserId { get; set; }
    public User.User? User { get; set; }

    public NotificationChannel Channel { get; set; }

    public NotificationStatus Status { get; set; } = NotificationStatus.Pending;

    public NotificationPriority Priority { get; set; } = NotificationPriority.Normal;

    /// <summary>
    /// The <c>NotificationTemplate.TemplateKey</c> this came from. A string rather than a foreign
    /// key on purpose: history must survive a template being renamed or deleted, and a row that
    /// says which template it came from is worth more than referential integrity here.
    /// </summary>
    public string? TemplateKey { get; set; }

    /// <summary>Rendered, not the source. What was actually sent, so history stays true after an edit.</summary>
    public string? Title { get; set; }

    /// <summary>Rendered body. For email this is the HTML that went out.</summary>
    public string? Message { get; set; }

    /// <summary>In-app only. Email and SMS cannot report a read, and Push reports it unreliably.</summary>
    public bool IsRead { get; set; }

    public DateTime? ReadAt { get; set; }

    /// <summary>
    /// Where the app should go when this is clicked, plus any ids the screen needs. jsonb.
    /// Free-form because each template knows its own destination and the hub does not need to.
    /// </summary>
    public Dictionary<string, string>? Data { get; set; }

    /// <summary>The provider's id for this message — the only handle for chasing a delivery with them.</summary>
    public string? ExternalMessageId { get; set; }

    public string? ErrorCode { get; set; }
    public string? ErrorMessage { get; set; }

    /// <summary>Set when a provider confirms arrival, which is always later and often never.</summary>
    public DateTime? DeliveredAt { get; set; }

    /// <summary>
    /// Ties this send back to the request that caused it, so a support question about one message
    /// can be traced to the API call and the log lines around it.
    /// </summary>
    public string? CorrelationId { get; set; }
}
