using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseResource;

public class DeleteCourseResourceValidator : LocalizedValidatorBase<DeleteCourseResourceCommand>
{
    public DeleteCourseResourceValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);

        RuleFor(x => x.ResourceId).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
    }
}
