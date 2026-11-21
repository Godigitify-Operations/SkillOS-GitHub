using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.Shared;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLab;

/// <summary>Replaces an existing lab's fields. The lab stays on its lesson.</summary>
public class UpdateCourseLabCommand : CourseLabPayload, IRequest<ErrorOr<Success>>
{
    public Guid LabId { get; set; }
}
