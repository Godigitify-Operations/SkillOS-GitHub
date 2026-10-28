using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.GoogleAuth.Commands.CompleteGoogleAuth;

/// <summary>
/// Shape only. Whether the code is real is Google's answer to give, and whether the state holds up
/// is the MAC's — neither is something a validator can pre-judge, so this stops at "both fields
/// were sent" and at lengths that keep a megabyte of nonsense out of an HMAC and an HTTP call.
/// </summary>
public class CompleteGoogleAuthValidator : LocalizedValidatorBase<CompleteGoogleAuthCommand>
{
    public CompleteGoogleAuthValidator()
    {
        RuleFor(x => x.Code)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(2048)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        RuleFor(x => x.State)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(512)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);
    }
}
