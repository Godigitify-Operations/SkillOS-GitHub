using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateInstituteCourse;

public class UpdateInstituteCourseValidator : LocalizedValidatorBase<UpdateInstituteCourseCommand>
{
    public UpdateInstituteCourseValidator()
    {
        NotEmpty(x => x.CourseSlug);
        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        RuleFor(x => x.CourseCode)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(50)
            .WithErrorCode(ErrorCodes.Validation.MaxLength)
            .When(x => !x.IsSkillOsCourse);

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
            .IsInEnum()
            .When(x => x.Category.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.DifficultyLevel)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.DurationWeeks)
            .InclusiveBetween(1, 52)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.TotalHours)
            .InclusiveBetween(1, 500)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
