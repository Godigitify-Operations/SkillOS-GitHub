using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Registration.Commands.VerifyCode;

public class VerifyCodeValidator : LocalizedValidatorBase<VerifyCodeCommand>
{
    public VerifyCodeValidator()
    {
        RuleFor(x => x.Channel).IsInEnum().WithErrorCode(ErrorCodes.Validation.InvalidRequest);
        RuleFor(x => x.Purpose)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest)
            .When(x => x.Purpose.HasValue);

        NotEmpty(x => x.Destination);
        MaximumLength(x => x.Destination, 256);

        NotEmpty(x => x.Code);

        // Shape only. A malformed code is rejected here without touching the database, which also
        // means a flood of junk cannot burn the attempt budget on a real code.
        RuleFor(x => x.Code)
            .Matches(@"^\d{6}$")
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
