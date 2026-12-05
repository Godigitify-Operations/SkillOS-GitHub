using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.ExtendInstituteContestDuration;

public sealed class ExtendInstituteContestDurationValidator : LocalizedValidatorBase<ExtendInstituteContestDurationCommand>
{
    public ExtendInstituteContestDurationValidator()
    {
        NotEmpty(x => x.Slug);

        RuleFor(x => x.ExtraMinutes)
            .InclusiveBetween(1, 240)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange)
            .WithMessage("Extra minutes must be between 1 and 240.");
    }
}
