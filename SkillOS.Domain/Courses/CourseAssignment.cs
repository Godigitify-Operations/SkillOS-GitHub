using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_assignments")]
public class CourseAssignment : AuditableGuidBase
{
    public Guid ModuleId { get; set; }
    public CourseCurriculumModule? Module { get; set; }

    public Guid? LectureId { get; set; }
    public CourseCurriculumLecture? Lecture { get; set; }

    public string AssignmentCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int TotalPoints { get; set; } = 100;
    public DateTime? DueDate { get; set; }
    public ContentVisibility Visibility { get; set; } = ContentVisibility.VisibleToStudents;
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => $"{AssignmentCode} - {Title}";
}

