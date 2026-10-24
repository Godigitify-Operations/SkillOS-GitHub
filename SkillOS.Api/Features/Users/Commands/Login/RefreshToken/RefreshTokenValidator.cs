using System;
using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Commands.Login.RefreshToken;

public class RefreshTokenValidator : LocalizedValidatorBase<RefreshTokenCommand>
{
    public RefreshTokenValidator()
    {
        RuleFor(x => x.RefreshToken).NotEmpty();
    }
}
