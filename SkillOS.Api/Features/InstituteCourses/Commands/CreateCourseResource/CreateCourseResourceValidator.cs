using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseResource;

public class CreateCourseResourceValidator : LocalizedValidatorBase<CreateCourseResourceCommand>
{
    public CreateCourseResourceValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);

        RuleFor(x => x.ModuleId).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);

        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        RuleFor(x => x.ResourceType).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        NotEmpty(x => x.ResourceUrl);
        MaximumLength(x => x.ResourceUrl, 2000);
    }
}
