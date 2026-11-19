using FluentValidation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands;

public class UpdateCourseLabValidator : CourseLabPayloadValidator<UpdateCourseLabCommand>
{
    public UpdateCourseLabValidator()
    {
        RuleFor(x => x.LabId).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
    }
}
