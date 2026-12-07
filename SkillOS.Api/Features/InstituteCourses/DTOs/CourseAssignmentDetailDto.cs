using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class CourseAssignmentDetailDto
{
    public Guid AssignmentId { get; set; }
    public Guid ModuleId { get; set; }
    public string? ModuleTitle { get; set; }
    public Guid? LectureId { get; set; }
    public string? LectureTitle { get; set; }
    public string AssignmentCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int TotalPoints { get; set; }
    public DateTime? DueDate { get; set; }
    public ContentVisibility Visibility { get; set; }
    public int OrderIndex { get; set; }
}
