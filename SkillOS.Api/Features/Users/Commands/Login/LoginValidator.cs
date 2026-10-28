using System;
using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Users.Commands.Login;

public class LoginValidator : LocalizedValidatorBase<LoginCommand>
{
    public LoginValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .When(x => string.IsNullOrWhiteSpace(x.UserName));

        RuleFor(x => x.UserName)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .When(x => string.IsNullOrWhiteSpace(x.Email));

        NotEmpty(x => x.Password);
    }
}
