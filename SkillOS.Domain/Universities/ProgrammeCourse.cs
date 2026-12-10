using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Courses;

namespace SkillOS.Domain.Universities;

[Table("tbl_programme_courses")]
public class ProgrammeCourse : AuditableGuidBase
{
    public int ProgrammeId { get; set; }
    public Programme? Programme { get; set; }

    public Guid? CohortId { get; set; }
    public Cohort? Cohort { get; set; }

    public Guid? CourseId { get; set; }
    public CourseDetail? Course { get; set; }

    public int Semester { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string? CourseClassification { get; set; }
    public decimal? Credits { get; set; }
    public int DisplayOrder { get; set; }

    public override string? GetEntityName() => CourseCode;
}

