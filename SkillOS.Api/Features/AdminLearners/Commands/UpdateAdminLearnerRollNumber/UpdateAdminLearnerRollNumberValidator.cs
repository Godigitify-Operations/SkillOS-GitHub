using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Commands.UpdateAdminLearnerRollNumber;

public sealed class UpdateAdminLearnerRollNumberValidator
    : LocalizedValidatorBase<UpdateAdminLearnerRollNumberCommand>
{
    public UpdateAdminLearnerRollNumberValidator()
    {
        RuleFor(x => x.RollNumber)
            .Must(r => string.IsNullOrWhiteSpace(r) || r.Trim().Length <= 100)
            .WithErrorCode(ErrorCodes.AdminLearner.RollNumberTooLong);
    }
}
