using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.InstituteCourses.Commands;

/// <summary>Replaces an existing lab's fields. The lab stays on its lesson.</summary>
public class UpdateCourseLabCommand : CourseLabPayload, IRequest<ErrorOr<Success>>
{
    public Guid LabId { get; set; }
}
