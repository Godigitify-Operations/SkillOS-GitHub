using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_curriculum_lectures")]
public class CourseCurriculumLecture : AuditableGuidBase
{
    public Guid ModuleId { get; set; }
    public CourseCurriculumModule? Module { get; set; }

    public string LectureNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public int? DurationSeconds { get; set; }

    public string DurationFormatted { get; set; } = string.Empty;
    public string? VideoBlob { get; set; }
    public bool IsFreePreview { get; set; }
    public int OrderIndex { get; set; }

    public ICollection<CourseResource> Resources { get; set; } = new List<CourseResource>();
    public ICollection<CourseLab> Labs { get; set; } = new List<CourseLab>();
    public ICollection<CourseAssignment> Assignments { get; set; } = new List<CourseAssignment>();

    public override string? GetEntityName() => Title;
}
