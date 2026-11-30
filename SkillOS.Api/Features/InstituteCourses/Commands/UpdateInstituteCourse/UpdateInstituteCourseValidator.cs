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

        NotEmpty(x => x.CourseCode);
        MaximumLength(x => x.CourseCode, 50);

        RuleFor(x => x.DepartmentId)
            .GreaterThan(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Semester)
            .InclusiveBetween(1, 8)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Credits)
            .GreaterThan(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        MaximumLength(x => x.Subtitle, 1000);

        RuleFor(x => x.Category)
            .IsInEnum()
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
