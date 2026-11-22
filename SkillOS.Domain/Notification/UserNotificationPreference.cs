using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Notification;

/// <summary>
/// Channels one person accepts. A row with TemplateKey overrides the account-wide row (null key).
/// No row means all channels — hence the true defaults. Preferences only ever remove channels.
/// </summary>
[Table("tbl_user_notification_preferences")]
public class UserNotificationPreference : AuditableIntBase
{
    public Guid UserId { get; set; }
    public User.User? User { get; set; }

    /// <summary>Null = account-wide default.</summary>
    public string? TemplateKey { get; set; }

    public bool EnableInApp { get; set; } = true;
    public bool EnableEmail { get; set; } = true;
    public bool EnableSms { get; set; } = true;
    public bool EnableWhatsApp { get; set; } = true;
    public bool EnablePush { get; set; } = true;
}
