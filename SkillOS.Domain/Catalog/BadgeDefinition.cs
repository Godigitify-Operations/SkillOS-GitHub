using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Catalog;

[Table("tbl_badge_definitions")]
public class BadgeDefinition : AuditableGuidBase
{
    public string Key { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public string Issuer { get; private set; } = "Techlearns";
    public BadgeType Type { get; private set; } = BadgeType.Badge;
    public string Category { get; private set; } = string.Empty;
    public string BadgeKey { get; private set; } = "trophy";
    public string ColorTheme { get; private set; } = "amber";
    public BadgeTriggerType TriggerType { get; private set; } = BadgeTriggerType.Automatic;
    public string? RuleJson { get; private set; }
    public bool IsRepeatable { get; private set; }
    public int DisplayOrder { get; private set; }

    private BadgeDefinition() { }

    public static BadgeDefinition Create(
        string key,
        string title,
        BadgeType type,
        string category,
        string badgeKey,
        string colorTheme,
        string? description = null,
        string? issuer = null,
        BadgeTriggerType triggerType = BadgeTriggerType.Automatic,
        string? ruleJson = null,
        bool isRepeatable = false,
        int displayOrder = 0)
    {
        return new BadgeDefinition
        {
            Id = Guid.CreateVersion7(),
            Key = key.Trim().ToLowerInvariant(),
            Title = title.Trim(),
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim(),
            Issuer = string.IsNullOrWhiteSpace(issuer) ? "Techlearns" : issuer.Trim(),
            Type = type,
            Category = category.Trim(),
            BadgeKey = badgeKey.Trim(),
            ColorTheme = colorTheme.Trim(),
            TriggerType = triggerType,
            RuleJson = ruleJson,
            IsRepeatable = isRepeatable,
            DisplayOrder = displayOrder,
        };
    }

    public bool UpdateMetadata(
        string title,
        BadgeType type,
        string category,
        string badgeKey,
        string colorTheme,
        string? description = null,
        string? issuer = null,
        BadgeTriggerType triggerType = BadgeTriggerType.Automatic,
        bool isRepeatable = false,
        int displayOrder = 0)
    {
        var normalizedTitle = title.Trim();
        var normalizedDescription = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        var normalizedIssuer = string.IsNullOrWhiteSpace(issuer) ? "Techlearns" : issuer.Trim();
        var normalizedCategory = category.Trim();
        var normalizedBadgeKey = badgeKey.Trim();
        var normalizedColorTheme = colorTheme.Trim();

        if (string.Equals(Title, normalizedTitle, StringComparison.Ordinal) &&
            string.Equals(Description, normalizedDescription, StringComparison.Ordinal) &&
            string.Equals(Issuer, normalizedIssuer, StringComparison.Ordinal) &&
            Type == type &&
            string.Equals(Category, normalizedCategory, StringComparison.Ordinal) &&
            string.Equals(BadgeKey, normalizedBadgeKey, StringComparison.Ordinal) &&
            string.Equals(ColorTheme, normalizedColorTheme, StringComparison.Ordinal) &&
            TriggerType == triggerType &&
            IsRepeatable == isRepeatable &&
            DisplayOrder == displayOrder)
        {
            return false;
        }

        Title = normalizedTitle;
        Description = normalizedDescription;
        Issuer = normalizedIssuer;
        Type = type;
        Category = normalizedCategory;
        BadgeKey = normalizedBadgeKey;
        ColorTheme = normalizedColorTheme;
        TriggerType = triggerType;
        IsRepeatable = isRepeatable;
        DisplayOrder = displayOrder;
        UpdatedAt = DateTime.UtcNow;

        return true;
    }

    public override string? GetEntityName() => Title;
}
