using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Registration.Commands.RegisterLearner;

public class RegisterLearnerValidator : LocalizedValidatorBase<RegisterLearnerCommand>
{
    public RegisterLearnerValidator()
    {
        NotEmpty(x => x.FullName);
        MaximumLength(x => x.FullName, 200);

        NotEmpty(x => x.Email);
        EmailAddress(x => x.Email);
        MaximumLength(x => x.Email, 256);

        When(x => !string.IsNullOrWhiteSpace(x.Phone), () =>
        {
            MaximumLength(x => x.Phone, 20);
            RuleFor(x => x.Phone!)
                .Matches(@"^\+?[\d\s\-()]{7,20}$")
                .WithErrorCode(ErrorCodes.Validation.InvalidPhone);
        });

        // Mirrors the register form's client-side rules exactly. Both exist: the client's version
        // is there so a mistake costs no round trip, and this one is there because the client is
        // not the only thing that can call this endpoint.
        NotEmpty(x => x.Password);
        MinimumLength(x => x.Password, 8);
        MaximumLength(x => x.Password, 128);
        RuleFor(x => x.Password)
            .Matches(@"[a-z]").WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .Matches(@"[A-Z]").WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .Matches(@"\d").WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .Matches(@"[^A-Za-z0-9]").WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        NotEmpty(x => x.EmailVerificationToken);
    }
}
