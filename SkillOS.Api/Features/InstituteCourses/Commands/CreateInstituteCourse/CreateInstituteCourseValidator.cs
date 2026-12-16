using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateInstituteCourse;

public class CreateInstituteCourseValidator : LocalizedValidatorBase<CreateInstituteCourseCommand>
{
    public CreateInstituteCourseValidator()
    {
        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        NotEmpty(x => x.CourseCode);
        MaximumLength(x => x.CourseCode, 50);

        RuleFor(x => x.DepartmentId)
            .GreaterThan(0)
            .When(x => !x.IsSkillOsCourse)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Semester)
            .InclusiveBetween(1, 12)
            .When(x => !x.IsSkillOsCourse)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Credits)
            .GreaterThan(0)
            .When(x => !x.IsSkillOsCourse)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        MaximumLength(x => x.Subtitle, 1000);
        MaximumLength(x => x.ThumbnailBlob, 500);
        RuleFor(x => x.ThumbnailBlob)
            .Must(k => string.IsNullOrEmpty(k) || (!k.Contains("://") && !k.StartsWith('/')))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.Category)
            .NotNull()
            .When(x => x.IsSkillOsCourse)
            .WithErrorCode(ErrorCodes.Validation.Required);

        RuleFor(x => x.Category)
            .IsInEnum()
            .When(x => x.Category.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.DifficultyLevel)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.Language)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);
    }
}
