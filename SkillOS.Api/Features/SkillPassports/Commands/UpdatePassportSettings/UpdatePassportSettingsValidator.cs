using System.Text.RegularExpressions;
using FluentValidation;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Commands.UpdatePassportSettings;

public sealed partial class UpdatePassportSettingsValidator : LocalizedValidatorBase<UpdatePassportSettingsCommand>
{
    [GeneratedRegex("^[a-z0-9]+(?:-[a-z0-9]+)*$")]
    private static partial Regex HandleRegex();

    public UpdatePassportSettingsValidator()
    {
        RuleFor(x => x.PublicHandle)
            .Cascade(CascadeMode.Stop)
            .MaximumLength(80)
            .WithErrorCode(ErrorCodes.Validation.MaxLength)
            .Must(h =>
            {
                var normalized = h!.Trim().ToLowerInvariant();
                return !string.IsNullOrEmpty(normalized) &&
                       HandleRegex().IsMatch(normalized) &&
                       !SkillPassportInitializer.IsReservedHandle(normalized);
            })
            .When(x => x.PublicHandle != null)
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);

        RuleFor(x => x.TitleBadge)
            .MaximumLength(120)
            .WithErrorCode(ErrorCodes.Validation.MaxLength);
    }
}
