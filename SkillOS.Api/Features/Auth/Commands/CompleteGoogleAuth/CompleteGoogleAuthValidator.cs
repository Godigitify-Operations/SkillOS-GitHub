using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.CompleteGoogleAuth;

/// <summary>Shape and length only; Google and the state MAC decide validity.</summary>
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
