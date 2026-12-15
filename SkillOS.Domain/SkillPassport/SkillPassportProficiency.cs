using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.SkillPassport;

[Table("tbl_skill_passport_proficiencies")]
public class SkillPassportProficiency : AuditableGuidBase
{
    public Guid SkillPassportId { get; private set; }
    public SkillPassport? SkillPassport { get; private set; }

    public string DomainName { get; private set; } = string.Empty;
    public int Percentage { get; private set; }
    public int DisplayOrder { get; private set; }

    private SkillPassportProficiency() { }

    public static SkillPassportProficiency Create(
        Guid skillPassportId,
        string domainName,
        int percentage,
        int displayOrder)
    {
        return new SkillPassportProficiency
        {
            Id = Guid.CreateVersion7(),
            SkillPassportId = skillPassportId,
            DomainName = domainName.Trim(),
            Percentage = Math.Clamp(percentage, 0, 100),
            DisplayOrder = displayOrder,
        };
    }

    public void UpdatePercentage(int percentage) =>
        Percentage = Math.Clamp(percentage, 0, 100);

    public override string? GetEntityName() => $"{DomainName} ({Percentage}%)";
}
