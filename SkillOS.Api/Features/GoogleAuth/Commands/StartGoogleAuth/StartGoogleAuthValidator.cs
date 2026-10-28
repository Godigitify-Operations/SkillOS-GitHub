using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.GoogleAuth.Commands.StartGoogleAuth;

public class StartGoogleAuthValidator : LocalizedValidatorBase<StartGoogleAuthCommand>
{
    public StartGoogleAuthValidator()
    {
        // An unmapped integer would otherwise bind to a GoogleAuthMode member that does not exist,
        // get signed into the state, and only fail on the callback's `Enum.IsDefined` — half a
        // round-trip through Google later.
        RuleFor(x => x.Mode)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);
    }
}
