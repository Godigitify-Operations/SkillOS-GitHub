using System;
using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Commands.Login;

public class LoginValidator : LocalizedValidatorBase<LoginCommand>
{
    public LoginValidator()
    {
        RuleFor(x => x.LoginIdentifier)
            .NotEmpty()
            .WithMessage("Email or username is required.");

        RuleFor(x => x.Password)
            .NotEmpty()
            .WithMessage("Password is required.");
    }
}
