using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_curriculum_lessons")]
public class CourseCurriculumLesson : AuditableGuidBase
{
    public Guid ModuleId { get; set; }
    public CourseCurriculumModule? Module { get; set; }

    public string LessonNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public LessonType LessonType { get; set; }
    public string DurationFormatted { get; set; } = string.Empty;
    public string? VideoBlob { get; set; }
    public bool IsFreePreview { get; set; }
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => Title;
}

