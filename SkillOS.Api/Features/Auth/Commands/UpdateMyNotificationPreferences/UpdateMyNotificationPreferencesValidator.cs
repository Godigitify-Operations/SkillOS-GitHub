using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMyNotificationPreferences;

public sealed class UpdateMyNotificationPreferencesValidator : LocalizedValidatorBase<UpdateMyNotificationPreferencesCommand>
{
    public UpdateMyNotificationPreferencesValidator()
    {
        NotNull(x => x.Items);
        RuleFor(x => x.Items)
            .Must(items => items == null || items.Count <= 50)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
