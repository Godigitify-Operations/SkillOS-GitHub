using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.SkillPassport;

[Table("tbl_skill_passport_achievements")]
public class SkillPassportAchievement : AuditableGuidBase
{
    public Guid SkillPassportId { get; private set; }
    public SkillPassport? SkillPassport { get; private set; }

    public string Title { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public string Category { get; private set; } = "Milestone";
    public DateTime AchievedAt { get; private set; } = DateTime.UtcNow;
    public int DisplayOrder { get; private set; }

    private SkillPassportAchievement() { }

    public static SkillPassportAchievement Create(
        Guid skillPassportId,
        string title,
        string? description,
        string category,
        DateTime achievedAt,
        int displayOrder)
    {
        return new SkillPassportAchievement
        {
            Id = Guid.CreateVersion7(),
            SkillPassportId = skillPassportId,
            Title = title.Trim(),
            Description = description?.Trim(),
            Category = string.IsNullOrWhiteSpace(category) ? "Milestone" : category.Trim(),
            AchievedAt = achievedAt,
            DisplayOrder = displayOrder,
        };
    }

    public override string? GetEntityName() => Title;
}
