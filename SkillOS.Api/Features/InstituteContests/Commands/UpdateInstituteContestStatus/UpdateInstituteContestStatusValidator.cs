using FluentValidation;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.UpdateInstituteContestStatus;

public sealed class UpdateInstituteContestStatusValidator : LocalizedValidatorBase<UpdateInstituteContestStatusCommand>
{
    public UpdateInstituteContestStatusValidator()
    {
        NotEmpty(x => x.Slug);

        RuleFor(x => x.Status)
            .Must(v => ContestStatusRules.ValidStatuses.Contains(v))
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest)
            .WithMessage("Status must be draft, upcoming, live, or ended.");
    }
}
