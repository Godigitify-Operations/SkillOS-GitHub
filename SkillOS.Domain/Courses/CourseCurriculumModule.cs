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
    [NotMapped]
    public string? LectureCountSummary { get => LessonCountSummary; set => LessonCountSummary = value; }
    public int OrderIndex { get; set; }

    public ICollection<CourseCurriculumLecture> Lectures { get; set; } = new List<CourseCurriculumLecture>();
    public ICollection<CourseLab> Labs { get; set; } = new List<CourseLab>();
    public ICollection<CourseAssignment> Assignments { get; set; } = new List<CourseAssignment>();

    public override string? GetEntityName() => Title;
}

