using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.ResetPassword;

public class ResetPasswordValidator : LocalizedValidatorBase<ResetPasswordCommand>
{
    public ResetPasswordValidator()
    {
        NotEmpty(x => x.Email);
        EmailAddress(x => x.Email);
        MaximumLength(x => x.Email, 256);

        RuleFor(x => x)
            .Must(x => x.VerificationToken.HasValue || !string.IsNullOrWhiteSpace(x.Code))
            .WithErrorCode(ErrorCodes.Validation.Required);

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
