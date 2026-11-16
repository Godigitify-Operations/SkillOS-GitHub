using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_reviews")]
public class CourseReview : AuditableGuidBase
{
    public Guid CourseId { get; set; }
    public CourseDetail? Course { get; set; }

    public Guid? UserId { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public string AuthorSubtitle { get; set; } = string.Empty;
    public string? AuthorAvatarBlob { get; set; }
    public int Rating { get; set; }
    public string Comment { get; set; } = string.Empty;

    public override string? GetEntityName() => AuthorName;
}

