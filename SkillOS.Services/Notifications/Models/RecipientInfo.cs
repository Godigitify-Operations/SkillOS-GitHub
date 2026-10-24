namespace SkillOS.Services.Notifications.Models;

/// <summary>
/// Where to reach one person, resolved once per send.
///
/// The hub looks this up from the user id before any channel runs, rather than each channel
/// fetching the user itself. Five channels resolving the same user is five queries for one
/// notification, and — worse — they could disagree if the record changed mid-send.
///
/// Every address is nullable because a user may genuinely not have one. A missing address is not an
/// error for the notification, only for that channel: no phone number means SMS reports "no
/// recipient" while email still goes out. The channel decides, not the hub.
/// </summary>
public class RecipientInfo
{
    public Guid UserId { get; set; }

    /// <summary>Used as the display name in email. Falls back to the username.</summary>
    public string DisplayName { get; set; } = string.Empty;

    public string? Email { get; set; }

    /// <summary>E.164 where possible. SMS and WhatsApp both read this.</summary>
    public string? Phone { get; set; }

    /// <summary>
    /// BCP-47 tag from the user record. Carried so a template can branch on it and so date and
    /// number formatting can follow the reader rather than the server.
    /// </summary>
    public string? LanguageCode { get; set; }
}
