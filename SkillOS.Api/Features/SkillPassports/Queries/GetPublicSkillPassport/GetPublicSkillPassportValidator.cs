using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Queries.GetPublicSkillPassport;

public sealed class GetPublicSkillPassportValidator : LocalizedValidatorBase<GetPublicSkillPassportQuery>
{
    public GetPublicSkillPassportValidator()
    {
        RuleFor(x => x.Handle)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(80)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);
    }
}
