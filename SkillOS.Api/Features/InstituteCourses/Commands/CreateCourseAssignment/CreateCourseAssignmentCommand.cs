using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseAssignment;

public class CreateCourseAssignmentCommand : IRequest<ErrorOr<CourseAssignmentDetailDto>>
{
    public string CourseSlug { get; set; } = string.Empty;
    public string AssignmentCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int TotalPoints { get; set; } = 100;
    public DateTime? DueDate { get; set; }
    public ContentVisibility Visibility { get; set; } = ContentVisibility.VisibleToStudents;
    public Guid ModuleId { get; set; }
    public Guid? LectureId { get; set; }
}
