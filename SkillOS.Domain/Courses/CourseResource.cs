using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_resources")]
public class CourseResource : AuditableGuidBase
{
    public Guid LessonId { get; set; }
    public CourseCurriculumLesson? Lesson { get; set; }

    public string Title { get; set; } = string.Empty;
    public AttachmentType ResourceType { get; set; }
    public string ResourceUrl { get; set; } = string.Empty;
    public long? FileSizeBytes { get; set; }
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => Title;
}

