using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.SkillPassport;

[Table("tbl_skill_passport_performance_points")]
public class SkillPassportPerformancePoint : AuditableGuidBase
{
    public Guid SkillPassportId { get; private set; }
    public SkillPassport? SkillPassport { get; private set; }

    public string PeriodLabel { get; private set; } = string.Empty;
    public int Score { get; private set; }
    public DateTime RecordedAt { get; private set; } = DateTime.UtcNow;
    public int DisplayOrder { get; private set; }

    private SkillPassportPerformancePoint() { }

    public static SkillPassportPerformancePoint Create(
        Guid skillPassportId,
        string periodLabel,
        int score,
        DateTime recordedAt,
        int displayOrder)
    {
        return new SkillPassportPerformancePoint
        {
            Id = Guid.CreateVersion7(),
            SkillPassportId = skillPassportId,
            PeriodLabel = periodLabel.Trim(),
            Score = Math.Clamp(score, 0, 100),
            RecordedAt = recordedAt,
            DisplayOrder = displayOrder,
        };
    }

    public override string? GetEntityName() => $"{PeriodLabel}: {Score}";
}
