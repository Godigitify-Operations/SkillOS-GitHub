using FluentValidation;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.RecordContestIntegrityEvent;

public sealed class RecordContestIntegrityEventValidator : LocalizedValidatorBase<RecordContestIntegrityEventCommand>
{
    public RecordContestIntegrityEventValidator()
    {
        NotEmpty(x => x.Slug);
        NotEmpty(x => x.Signal);
        MaximumLength(x => x.Signal, 120);
        RuleFor(x => x.Signal)
            .Must(s => !string.IsNullOrWhiteSpace(s) && ContestStatusRules.IntegritySignalPolicies.ContainsKey(s.Trim()))
            .WithErrorCode(ErrorCodes.Contest.IntegritySignalRequired);
        MaximumLength(x => x.Detail, 500);
    }
}
