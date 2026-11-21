using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Notification;

/// <summary>
/// One event's wording for every channel. Every body is Liquid. An empty body means the event
/// doesn't go out on that channel.
/// </summary>
[Table("tbl_notification_templates")]
public class NotificationTemplate : AuditableIntBase
{
    /// <summary>Stable key callers send by, e.g. SCHOLARSHIP_DEADLINE_NEAR. Never a display string.</summary>
    public string TemplateKey { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? Category { get; set; }

    /// <summary>Liquid, plain text.</summary>
    public string? EmailSubject { get; set; }

    /// <summary>Liquid, producing HTML.</summary>
    public string? EmailBody { get; set; }

    public string? SmsBody { get; set; }

    /// <summary>
    /// The operator's approved template id. Indian regulation requires SMS templates to be
    /// pre-registered, and the provider rejects any body that doesn't match exactly.
    /// </summary>
    public string? SmsProviderTemplateId { get; set; }

    /// <summary>False until the operator approves it; the channel won't send otherwise.</summary>
    public bool IsSmsApproved { get; set; }

    public string? WhatsAppBody { get; set; }
    public string? WhatsAppProviderTemplateId { get; set; }
    public bool IsWhatsAppApproved { get; set; }

    public string? InAppTitle { get; set; }
    public string? InAppBody { get; set; }

    /// <summary>A lucide-react icon name, not a URL.</summary>
    public string? InAppIcon { get; set; }

    public string? PushTitle { get; set; }
    public string? PushBody { get; set; }

    /// <summary>jsonb list of the values this template expects.</summary>
    public List<TemplatePlaceholder>? Placeholders { get; set; }
}
