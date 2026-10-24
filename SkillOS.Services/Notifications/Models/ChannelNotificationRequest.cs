using SkillOS.Domain.Enum;

namespace SkillOS.Services.Notifications.Models;

/// <summary>
/// What one channel is handed: already rendered, already addressed, ready to send.
///
/// The separation from <see cref="NotificationRequest"/> is what keeps channels simple. By the time
/// a channel sees this, the template has been chosen and rendered, the recipient resolved and the
/// user's preferences applied — so an implementation is only "hand this string to this provider",
/// with no template logic and no database access of its own.
/// </summary>
public class ChannelNotificationRequest
{
    /// <summary>Shared across every channel of one send, and written to each log row as its GroupId.</summary>
    public Guid GroupId { get; set; }

    public RecipientInfo Recipient { get; set; } = new();

    public NotificationPriority Priority { get; set; }

    public string? TemplateKey { get; set; }

    /// <summary>The rendered body for THIS channel. HTML for email, plain text elsewhere.</summary>
    public string Content { get; set; } = string.Empty;

    /// <summary>Email subject, rendered. Null for channels that have no such concept.</summary>
    public string? Subject { get; set; }

    /// <summary>Heading for in-app and push. Null elsewhere.</summary>
    public string? Title { get; set; }

    public Dictionary<string, string>? Data { get; set; }

    /// <summary>
    /// The operator's approved template id, for SMS and WhatsApp only.
    ///
    /// Those providers do not accept free text: they take a registered template id plus its values,
    /// and reject anything else. So <see cref="Content"/> is what we log and preview, while this
    /// plus <see cref="Placeholders"/> is what actually crosses the wire.
    /// </summary>
    public string? ProviderTemplateId { get; set; }

    /// <summary>
    /// The unrendered values, kept alongside the rendered content for exactly the reason above —
    /// a provider that takes a template id needs the values separately, not baked into a string.
    /// </summary>
    public Dictionary<string, object>? Placeholders { get; set; }

    public string? CorrelationId { get; set; }
}
