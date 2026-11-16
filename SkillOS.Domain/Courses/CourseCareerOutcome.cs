using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_career_outcomes")]
public class CourseCareerOutcome : AuditableGuidBase
{
    public Guid CourseId { get; set; }
    public CourseDetail? Course { get; set; }

    public string RoleTitle { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? AverageSalary { get; set; }
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => RoleTitle;
}

