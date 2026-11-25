using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.ActivateStudentAccount;

public class ActivateStudentAccountValidator : LocalizedValidatorBase<ActivateStudentAccountCommand>
{
    public ActivateStudentAccountValidator()
    {
        NotEmpty(x => x.Token);

        NotEmpty(x => x.Password);
        MinimumLength(x => x.Password, 8);
        MaximumLength(x => x.Password, 128);

        RuleFor(x => x.Password)
            .Matches("[A-Z]")
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.Password)
            .Matches("[0-9]")
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.Password)
            .Matches(@"[!@#$%^&*(),.?"":{}|<>]")
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
