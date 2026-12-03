using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Commands.AddPassportSkill;

public sealed class AddPassportSkillValidator : LocalizedValidatorBase<AddPassportSkillCommand>
{
    public AddPassportSkillValidator()
    {
        RuleFor(x => x.Category)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.SkillName)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(80)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);
    }
}
