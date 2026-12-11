using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.Registration.Shared;

namespace SkillOS.Api.Features.Registration.Commands.RegisterLearner;

public class RegisterLearnerValidator : LocalizedValidatorBase<RegisterLearnerCommand>
{
    public RegisterLearnerValidator()
    {
        When(x => string.IsNullOrWhiteSpace(x.FirstName) && string.IsNullOrWhiteSpace(x.LastName), () =>
        {
            NotEmpty(x => x.FullName);
            MaximumLength(x => x.FullName, 200);
        });

        When(x => !string.IsNullOrWhiteSpace(x.FirstName) || !string.IsNullOrWhiteSpace(x.LastName), () =>
        {
            MaximumLength(x => x.FirstName, 100);
            MaximumLength(x => x.LastName, 100);
        });

        RuleFor(x => x.GetResolvedFullName())
            .MaximumLength(200)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);

        NotEmpty(x => x.Email);
        EmailAddress(x => x.Email);
        MaximumLength(x => x.Email, 256);

        When(x => !string.IsNullOrWhiteSpace(x.Phone), () =>
        {
            MaximumLength(x => x.Phone, 20);
            RuleFor(x => x.Phone)
                .Matches(@"^\+?[1-9][\d\s\-().]{6,19}$")
                .Must(p =>
                {
                    if (string.IsNullOrWhiteSpace(p)) return true;
                    var normalized = VerificationDestination.NormalizePhone(p);
                    return System.Text.RegularExpressions.Regex.IsMatch(normalized, @"^\+?[1-9]\d{6,14}$");
                })
                .WithErrorCode(ErrorCodes.Validation.InvalidPhone);
        });

        // Mirrors the register form's client-side rules.
        NotEmpty(x => x.Password);
        MinimumLength(x => x.Password, 8);
        MaximumLength(x => x.Password, 128);
        RuleFor(x => x.Password)
            .Matches(@"[a-z]").WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .Matches(@"[A-Z]").WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .Matches(@"\d").WithErrorCode(ErrorCodes.Validation.InvalidFormat)
            .Matches(@"[^A-Za-z0-9]").WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        NotEmpty(x => x.EmailVerificationToken);

        RuleFor(x => x.AgreeTerms)
            .Equal(true)
            .WithErrorCode(ErrorCodes.Validation.Required);

        RuleFor(x => x.SignUpProvider)
            .Must(p => string.IsNullOrWhiteSpace(p) ||
                       p.Trim().ToLowerInvariant() is "password" or "google" or "github")
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
