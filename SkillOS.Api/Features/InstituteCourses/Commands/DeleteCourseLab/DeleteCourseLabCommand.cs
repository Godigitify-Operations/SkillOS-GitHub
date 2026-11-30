using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseLab;

public class DeleteCourseLabCommand : IRequest<ErrorOr<Success>>
{
    public string CourseSlug { get; set; } = string.Empty;
    public Guid LabId { get; set; }
}
