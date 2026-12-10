using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.UpdateCohortStatus;

public class UpdateCohortStatusValidator : LocalizedValidatorBase<UpdateCohortStatusCommand>
{
    public UpdateCohortStatusValidator()
    {
        NotEmpty(x => x.Id);
        RuleFor(x => x.Status).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
