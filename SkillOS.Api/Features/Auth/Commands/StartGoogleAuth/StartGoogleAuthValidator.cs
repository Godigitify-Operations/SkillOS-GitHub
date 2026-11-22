using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.StartGoogleAuth;

public class StartGoogleAuthValidator : LocalizedValidatorBase<StartGoogleAuthCommand>
{
    public StartGoogleAuthValidator()
    {
        // Reject unmapped integers now rather than on the callback.
        RuleFor(x => x.Mode)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);
    }
}
