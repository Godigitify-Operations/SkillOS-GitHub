using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLecture;

public class CreateCourseLectureValidator : LocalizedValidatorBase<CreateCourseLectureCommand>
{
    public CreateCourseLectureValidator()
    {
        RuleFor(x => x.DurationSeconds).GreaterThan(0).LessThanOrEqualTo(604800).When(x => x.DurationSeconds.HasValue);
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);

        NotEmpty(x => x.ModuleId);

        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        MaximumLength(x => x.LectureNumber, 50);
        MaximumLength(x => x.DurationFormatted, 50);
        MaximumLength(x => x.VideoBlob, 500);
    }
}
