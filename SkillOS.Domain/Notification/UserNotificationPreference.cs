using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Notification;

/// <summary>
/// Which channels one person is willing to be reached on.
///
/// Two levels, resolved most-specific-first: a row with <see cref="TemplateKey"/> set governs that
/// one template, and a row with it null is the account-wide default. So "everything except SMS,
/// but do text me about deadlines" is two rows rather than a special case in code.
///
/// **Absence means consent.** No row at all is treated as all channels enabled, which is why the
/// defaults below are <c>true</c>. The alternative — writing a row per user on signup — means
/// anyone created before this feature existed silently receives nothing, and a bug in the seeding
/// looks exactly like a quiet system.
///
/// Preferences are a filter on top of what the caller asked for; they never add a channel. And
/// <c>NotificationPriority.Urgent</c> is expected to bypass them entirely — you cannot opt out of
/// a password reset.
/// </summary>
[Table("tbl_user_notification_preferences")]
public class UserNotificationPreference : AuditableIntBase
{
    public Guid UserId { get; set; }
    public User.User? User { get; set; }

    /// <summary>Null = the account-wide default. Set = an override for that one template.</summary>
    public string? TemplateKey { get; set; }

    public bool EnableInApp { get; set; } = true;
    public bool EnableEmail { get; set; } = true;
    public bool EnableSms { get; set; } = true;
    public bool EnableWhatsApp { get; set; } = true;
    public bool EnablePush { get; set; } = true;
}
