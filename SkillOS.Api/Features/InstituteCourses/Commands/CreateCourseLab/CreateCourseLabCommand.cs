using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Shared;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLab;

/// <summary>
/// Adds a lab to a lesson. <see cref="LessonId"/> null creates a new lesson for the lab in
/// <see cref="ModuleId"/> (or the course's first module); a supplied id must exist and must not
/// already carry a lab — changing an existing lab is <see cref="UpdateCourseLabCommand"/>.
/// </summary>
public class CreateCourseLabCommand : CourseLabPayload, IRequest<ErrorOr<CourseLabDetailDto>>
{
    public Guid? ModuleId { get; set; }
    public Guid? LessonId { get; set; }
}
