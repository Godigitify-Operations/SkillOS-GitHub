using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.SkillPassport;

[Table("tbl_skill_passport_skills")]
public class SkillPassportSkill : AuditableGuidBase
{
    public Guid SkillPassportId { get; private set; }
    public SkillPassport? SkillPassport { get; private set; }

    public SkillCategory Category { get; private set; }
    public string SkillName { get; private set; } = string.Empty;
    public string? IconKey { get; private set; }
    public bool IsVerified { get; private set; }
    public string Source { get; private set; } = "manual";
    public int DisplayOrder { get; private set; }

    private SkillPassportSkill() { }

    public static SkillPassportSkill Create(
        Guid skillPassportId,
        SkillCategory category,
        string skillName,
        string? iconKey = null,
        bool isVerified = false,
        string source = "manual",
        int displayOrder = 0)
    {
        return new SkillPassportSkill
        {
            Id = Guid.CreateVersion7(),
            SkillPassportId = skillPassportId,
            Category = category,
            SkillName = skillName.Trim(),
            IconKey = iconKey,
            IsVerified = isVerified,
            Source = source,
            DisplayOrder = displayOrder,
        };
    }

    public override string? GetEntityName() => $"{Category.ToDisplayName()}: {SkillName}";
}
