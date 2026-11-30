using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseAssignment;

public class DeleteCourseAssignmentCommand : IRequest<ErrorOr<Success>>
{
    public string CourseSlug { get; set; } = string.Empty;
    public Guid AssignmentId { get; set; }
}
