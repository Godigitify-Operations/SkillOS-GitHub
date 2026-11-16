using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Courses;

[Table("tbl_instructors")]
public class Instructor : AuditableGuidBase
{
    public string Name { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Bio { get; set; } = string.Empty;
    public string AvatarBlob { get; set; } = string.Empty;
    public bool IsVerified { get; set; }
    public string ExperienceYears { get; set; } = string.Empty;
    public string TotalCourses { get; set; } = string.Empty;
    public string TotalLearners { get; set; } = string.Empty;

    public ICollection<CourseDetail> Courses { get; set; } = new List<CourseDetail>();

    public override string? GetEntityName() => Name;
}

