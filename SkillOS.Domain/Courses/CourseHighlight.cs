using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_highlights")]
public class CourseHighlight : AuditableGuidBase
{
    public Guid CourseId { get; set; }
    public CourseDetail? Course { get; set; }

    public HighlightType Type { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? IconBlob { get; set; }
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => Title;
}

