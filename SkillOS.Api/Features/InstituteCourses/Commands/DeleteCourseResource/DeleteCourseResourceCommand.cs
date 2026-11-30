using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseResource;

public class DeleteCourseResourceCommand : IRequest<ErrorOr<Success>>
{
    public string CourseSlug { get; set; } = string.Empty;
    public Guid ResourceId { get; set; }
}
