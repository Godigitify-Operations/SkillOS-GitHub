namespace SkillOS.Services.Notifications.Models;

/// <summary>
/// Resolved once per send, before any channel runs. A missing address only affects that channel.
/// </summary>
public class RecipientInfo
{
    public Guid UserId { get; set; }

    public string DisplayName { get; set; } = string.Empty;

    public string? Email { get; set; }

    /// <summary>E.164 where possible.</summary>
    public string? Phone { get; set; }

    /// <summary>BCP-47 tag, for template branching and date/number formatting.</summary>
    public string? LanguageCode { get; set; }
}
