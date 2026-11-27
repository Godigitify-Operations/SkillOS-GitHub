using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.StartGitHubAuth;

public class StartGitHubAuthValidator : LocalizedValidatorBase<StartGitHubAuthCommand>
{
    public StartGitHubAuthValidator()
    {
        RuleFor(x => x.Mode)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);
    }
}
