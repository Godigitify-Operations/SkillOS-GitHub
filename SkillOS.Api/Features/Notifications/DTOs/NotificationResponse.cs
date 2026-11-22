using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Notifications.DTOs;

/// <summary>An inbox item. Narrower than NotificationLog: no provider ids, errors or correlation ids.</summary>
public class NotificationResponse
{
    public Guid Id { get; set; }

    /// <summary>Shared by every channel of one send.</summary>
    public Guid GroupId { get; set; }

    public NotificationChannel Channel { get; set; }

    public NotificationPriority Priority { get; set; }

    public string? TemplateKey { get; set; }

    public string? Title { get; set; }

    public string? Message { get; set; }

    public bool IsRead { get; set; }

    public DateTime? ReadAt { get; set; }

    /// <summary>Where a click should go, plus ids that screen needs.</summary>
    public Dictionary<string, string>? Data { get; set; }

    public DateTime CreatedAt { get; set; }
}
