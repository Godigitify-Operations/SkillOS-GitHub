using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_projects")]
public class CourseProject : AuditableGuidBase
{
    public Guid CourseId { get; set; }
    public CourseDetail? Course { get; set; }

    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    public string ThumbnailBlob { get; set; } = string.Empty;
    public string? IconBlob { get; set; }

    public List<string> ToolsUsed { get; set; } = new();
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => Title;
}

