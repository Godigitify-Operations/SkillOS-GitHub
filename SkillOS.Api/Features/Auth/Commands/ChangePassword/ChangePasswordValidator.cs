using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.ChangePassword;

public sealed class ChangePasswordValidator : LocalizedValidatorBase<ChangePasswordCommand>
{
    public ChangePasswordValidator()
    {
        NotEmpty(x => x.CurrentPassword);

        NotEmpty(x => x.NewPassword);
        MinimumLength(x => x.NewPassword, 8);
        MaximumLength(x => x.NewPassword, 128);
        RuleFor(x => x.NewPassword)
            .Matches(@"[a-z]").WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .Matches(@"[A-Z]").WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .Matches(@"\d").WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .Matches(@"[^A-Za-z0-9]").WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
