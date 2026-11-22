using FluentValidation;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.InstituteCourses.Shared;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLab;

public class UpdateCourseLabValidator : CourseLabPayloadValidator<UpdateCourseLabCommand>
{
    public UpdateCourseLabValidator()
    {
        RuleFor(x => x.LabId).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
    }
}
