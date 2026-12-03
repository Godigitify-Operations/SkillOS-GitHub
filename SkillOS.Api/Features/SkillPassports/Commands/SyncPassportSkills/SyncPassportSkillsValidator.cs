using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Commands.SyncPassportSkills;

public sealed class SyncPassportSkillsValidator : LocalizedValidatorBase<SyncPassportSkillsCommand>
{
    public SyncPassportSkillsValidator()
    {
        RuleFor(x => x.Skills)
            .NotNull().WithErrorCode(ErrorCodes.Validation.Required)
            .Must(s => s.Count <= 60).WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.Skills)
            .NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(80).WithErrorCode(ErrorCodes.Validation.MaxLength);
    }
}
