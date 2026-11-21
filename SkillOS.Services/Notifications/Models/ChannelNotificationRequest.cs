using SkillOS.Domain.Enum;

namespace SkillOS.Services.Notifications.Models;

/// <summary>What a channel receives: already rendered, addressed and filtered by preferences.</summary>
public class ChannelNotificationRequest
{
    /// <summary>Written to each log row as its GroupId.</summary>
    public Guid GroupId { get; set; }

    public RecipientInfo Recipient { get; set; } = new();

    public NotificationPriority Priority { get; set; }

    public string? TemplateKey { get; set; }

    public string Content { get; set; } = string.Empty;

    public string? Subject { get; set; }

    public string? Title { get; set; }

    public Dictionary<string, string>? Data { get; set; }

    /// <summary>
    /// SMS and WhatsApp only: providers take a registered template id plus <see cref="Placeholders"/>,
    /// not free text. <see cref="Content"/> is what we log.
    /// </summary>
    public string? ProviderTemplateId { get; set; }

    public Dictionary<string, object>? Placeholders { get; set; }

    public string? CorrelationId { get; set; }
}
