using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.CompleteGitHubAuth;

public class CompleteGitHubAuthValidator : LocalizedValidatorBase<CompleteGitHubAuthCommand>
{
    public CompleteGitHubAuthValidator()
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
