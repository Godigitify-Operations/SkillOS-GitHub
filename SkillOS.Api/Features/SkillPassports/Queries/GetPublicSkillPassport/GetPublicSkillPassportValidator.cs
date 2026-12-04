using System.Text.RegularExpressions;
using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Queries.GetPublicSkillPassport;

public sealed partial class GetPublicSkillPassportValidator : LocalizedValidatorBase<GetPublicSkillPassportQuery>
{
    [GeneratedRegex("^[a-z0-9]+(?:-[a-z0-9]+)*$", RegexOptions.IgnoreCase)]
    private static partial Regex HandleRegex();

    public GetPublicSkillPassportValidator()
    {
        RuleFor(x => x.Handle)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(80)
            .WithErrorCode(ErrorCodes.Validation.MaxLength)
            .Must(h => HandleRegex().IsMatch(h.Trim()))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
