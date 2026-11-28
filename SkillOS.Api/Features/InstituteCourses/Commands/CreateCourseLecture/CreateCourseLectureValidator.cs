using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLecture;

public class CreateCourseLectureValidator : LocalizedValidatorBase<CreateCourseLectureCommand>
{
    public CreateCourseLectureValidator()
    {
        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        NotEmpty(x => x.ModuleId);
    }
}
