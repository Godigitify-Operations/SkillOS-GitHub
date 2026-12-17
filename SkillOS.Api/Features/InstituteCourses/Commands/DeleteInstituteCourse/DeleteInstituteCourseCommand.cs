using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteInstituteCourse;

public sealed class DeleteInstituteCourseCommand : IRequest<ErrorOr<Success>>
{
    public string CourseSlug { get; set; } = string.Empty;
}
