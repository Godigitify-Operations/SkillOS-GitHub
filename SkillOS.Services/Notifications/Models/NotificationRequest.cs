using SkillOS.Domain.Enum;

namespace SkillOS.Services.Notifications.Models;

/// <summary>A template key, values and channels. Callers never write per-channel wording.</summary>
public class NotificationRequest
{
    public Guid UserId { get; set; }

    /// <summary>Channels to attempt; each dropped channel is reported as its own result.</summary>
    public NotificationChannelFlags Channels { get; set; } = NotificationChannelFlags.DigitalOnly;

    public string TemplateKey { get; set; } = string.Empty;

    /// <summary>
    /// Values for the template's placeholders. Pass raw values (dates, numbers) and let the template
    /// format them.
    /// </summary>
    public Dictionary<string, object> Placeholders { get; set; } = new();

    /// <summary>Where a click should go, plus ids that screen needs. Not rendered.</summary>
    public Dictionary<string, string>? Data { get; set; }

    public NotificationPriority Priority { get; set; } = NotificationPriority.Normal;

    /// <summary>
    /// Resolved from <see cref="UserId"/> when null. Set it only when the destination differs, e.g. a
    /// change-of-address notice to the old address.
    /// </summary>
    public RecipientInfo? Recipient { get; set; }

    public string? CorrelationId { get; set; }
}
