using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Universities;

[Table("tbl_programmes")]
public class Programme : AuditableIntBase
{
    public Guid UniversityId { get; set; }
    public University? University { get; set; }

    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public string Slug { get; set; } = string.Empty;
    public EducationLevel EducationLevel { get; set; }

    public int? FieldOfStudyId { get; set; }
    public FieldOfStudy? FieldOfStudy { get; set; }

    public decimal? DurationYears { get; set; }
    public ProgrammeMode ProgramMode { get; set; } = ProgrammeMode.FullTime;
    public decimal? TuitionFee { get; set; }
    public Currency Currency { get; set; } = Currency.Inr;
    public string? EligibilityCriteria { get; set; }
    public string? DegreeAwarded { get; set; }
    public ProgrammeStatus Status { get; set; } = ProgrammeStatus.Active;

    public ICollection<ProgrammeIntake> Intakes { get; set; } = new List<ProgrammeIntake>();
    public ICollection<ProgrammeCourse> ProgrammeCourses { get; set; } = new List<ProgrammeCourse>();

    public override string? GetEntityName() => Name;
}
