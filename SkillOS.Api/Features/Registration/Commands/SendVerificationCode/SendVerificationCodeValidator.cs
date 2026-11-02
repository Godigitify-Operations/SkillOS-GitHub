using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Domain.Enum;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Registration.Commands.SendVerificationCode;

public class SendVerificationCodeValidator : LocalizedValidatorBase<SendVerificationCodeCommand>
{
    public SendVerificationCodeValidator()
    {
        RuleFor(x => x.Channel).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);
        RuleFor(x => x.Purpose).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        NotEmpty(x => x.Destination);
        MaximumLength(x => x.Destination, 256);

        RuleFor(x => x.Destination)
            .EmailAddress()
            .WithErrorCode(ErrorCodes.Validation.InvalidEmail)
            .When(x => x.Channel == VerificationChannel.Email);

        // Same shape the register form enforces client-side: digits, spaces, dashes, optional
        // leading +. Loose on purpose — the API stores a free-text phone, and a strict national
        // format would reject the international learners this product is for.
        RuleFor(x => x.Destination)
            .Matches(@"^\+?[\d\s\-()]{7,20}$")
            .WithErrorCode(ErrorCodes.Validation.InvalidPhone)
            .When(x => x.Channel == VerificationChannel.Phone);
    }
}
