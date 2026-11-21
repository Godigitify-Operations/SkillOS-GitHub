namespace SkillOS.Domain.Notification;

/// <summary>A value a template expects, checked before sending. Stored as jsonb on the template.</summary>
public class TemplatePlaceholder
{
    /// <summary>The name inside the braces: <c>{{ learnerName }}</c> → <c>learnerName</c>.</summary>
    public string Key { get; set; } = string.Empty;

    public string? Description { get; set; }

    /// <summary>Refuse the send when missing. Optional ones render empty.</summary>
    public bool IsRequired { get; set; } = true;

    public string? SampleValue { get; set; }
}
