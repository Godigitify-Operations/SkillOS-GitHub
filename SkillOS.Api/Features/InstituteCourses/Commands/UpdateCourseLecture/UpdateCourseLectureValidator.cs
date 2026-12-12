using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLecture;

public class UpdateCourseLectureValidator : LocalizedValidatorBase<UpdateCourseLectureCommand>
{
    public UpdateCourseLectureValidator()
    {
        NotEmpty(x => x.LectureId);

        RuleFor(x => x.DurationSeconds).GreaterThan(0).LessThanOrEqualTo(604800).When(x => x.DurationSeconds.HasValue);
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);

        MaximumLength(x => x.Title, 300);
        MaximumLength(x => x.LectureNumber, 50);
        MaximumLength(x => x.DurationFormatted, 50);
        MaximumLength(x => x.VideoBlob, 500);
    }
}
