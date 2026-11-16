using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Universities;

[Table("tbl_programme_intakes")]
public class ProgrammeIntake : AuditableIntBase
{
    public int ProgrammeId { get; set; }
    public Programme? Programme { get; set; }

    public IntakeMonth IntakeMonth { get; set; } = IntakeMonth.September;
    public string AcademicYear { get; set; } = string.Empty;
    public DateTime? ApplicationStartDate { get; set; }
    public DateTime? ApplicationEndDate { get; set; }
    public int? TotalSeats { get; set; }
    public int? AvailableSeats { get; set; }

    public override string? GetEntityName() => AcademicYear;
}

