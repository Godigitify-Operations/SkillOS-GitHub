using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Shared;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLab;

/// <summary>
/// Adds a lab to a lesson without one. Null <see cref="LessonId"/> creates a lesson in
/// <see cref="ModuleId"/> (or the first module).
/// </summary>
public class CreateCourseLabCommand : CourseLabPayload, IRequest<ErrorOr<CourseLabDetailDto>>
{
    public Guid? ModuleId { get; set; }
    public Guid? LessonId { get; set; }
}
