using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseModule;

public class CreateCourseModuleValidator : LocalizedValidatorBase<CreateCourseModuleCommand>
{
    public CreateCourseModuleValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);

        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        MaximumLength(x => x.LectureCountSummary, 100);

        RuleForEach(x => x.Lectures).ChildRules(lecture =>
        {
            lecture.RuleFor(l => l.Title).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
                .MaximumLength(300).WithErrorCode(ErrorCodes.Validation.MaxLength);
            lecture.RuleFor(l => l.DurationFormatted)
                .MaximumLength(50).WithErrorCode(ErrorCodes.Validation.MaxLength)
                .When(l => !string.IsNullOrEmpty(l.DurationFormatted));
            lecture.RuleFor(l => l.VideoBlob).MaximumLength(500).When(l => l.VideoBlob != null)
                .WithErrorCode(ErrorCodes.Validation.MaxLength);
        });
    }
}
