using FluentValidation;
using SkillOS.Api.Features.Registration.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMe;

public sealed class UpdateMeValidator : LocalizedValidatorBase<UpdateMeCommand>
{
    public UpdateMeValidator()
    {
        MaximumLength(x => x.FirstName, 100);
        MaximumLength(x => x.LastName, 100);
        MaximumLength(x => x.Location, 150);
        MaximumLength(x => x.State, 150);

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
    }
}
