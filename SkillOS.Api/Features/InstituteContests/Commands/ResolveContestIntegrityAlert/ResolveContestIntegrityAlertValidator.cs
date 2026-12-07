using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.ResolveContestIntegrityAlert;

public sealed class ResolveContestIntegrityAlertValidator : LocalizedValidatorBase<ResolveContestIntegrityAlertCommand>
{
    public ResolveContestIntegrityAlertValidator()
    {
        NotEmpty(x => x.Slug);

        RuleFor(x => x.AlertId)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required);
    }
}
