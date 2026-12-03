using FluentValidation;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Commands.SyncPassportSkills;

public sealed class SyncPassportSkillsValidator : LocalizedValidatorBase<SyncPassportSkillsCommand>
{
    public SyncPassportSkillsValidator()
    {
        RuleFor(x => x.Skills)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithErrorCode(ErrorCodes.Validation.Required)
            .Must(s => s != null && s.Count <= SkillCatalogSubmissionHelper.MaxSkillsPerPassport)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.Skills)
            .NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(80).WithErrorCode(ErrorCodes.Validation.MaxLength);
    }
}
