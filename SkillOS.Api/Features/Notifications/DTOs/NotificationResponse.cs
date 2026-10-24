using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Notifications.DTOs;

/// <summary>
/// One notification as the in-app inbox shows it.
///
/// Projected from <c>NotificationLog</c>, but deliberately narrower. The log row also carries the
/// provider's message id, the error code and the correlation id — operational detail that belongs
/// in support tooling, not in a response any signed-in user can read.
/// </summary>
public class NotificationResponse
{
    public Guid Id { get; set; }

    /// <summary>Shared by every channel of one send. Lets a client collapse duplicates.</summary>
    public Guid GroupId { get; set; }

    public NotificationChannel Channel { get; set; }

    public NotificationPriority Priority { get; set; }

    /// <summary>Which template produced this — useful for grouping and for per-template preferences.</summary>
    public string? TemplateKey { get; set; }

    public string? Title { get; set; }

    /// <summary>The rendered body, as it was sent. Plain text for in-app.</summary>
    public string? Message { get; set; }

    public bool IsRead { get; set; }

    public DateTime? ReadAt { get; set; }

    /// <summary>Where clicking it should go, plus any ids that screen needs. See NotificationLog.Data.</summary>
    public Dictionary<string, string>? Data { get; set; }

    /// <summary>ISO-8601 UTC — every DateTime crossing this API is normalized by UtcDateTimeJsonConverter.</summary>
    public DateTime CreatedAt { get; set; }
}
