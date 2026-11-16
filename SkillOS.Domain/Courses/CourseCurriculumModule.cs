using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_curriculum_modules")]
public class CourseCurriculumModule : AuditableGuidBase
{
    public Guid CourseId { get; set; }
    public CourseDetail? Course { get; set; }

    public string Title { get; set; } = string.Empty;
    public string? LessonCountSummary { get; set; }
    public int OrderIndex { get; set; }

    public ICollection<CourseCurriculumLesson> Lessons { get; set; } = new List<CourseCurriculumLesson>();

    public override string? GetEntityName() => Title;
}

