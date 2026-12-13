using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Shared;

/// <summary>The rules for <see cref="InstituteAdminInviteCommandBase"/>, included by the create and invite validators.</summary>
public class InstituteAdminInviteCommandBaseValidator : LocalizedValidatorBase<InstituteAdminInviteCommandBase>
{
    public InstituteAdminInviteCommandBaseValidator()
    {
        MaximumLength(x => x.PersonalNote, InstituteAdminInviteHelper.PersonalNoteMaxLength);
        RuleFor(x => x.ExpiresInDays)
            .Must(days => InstituteAdminInviteHelper.AllowedExpiryDays.Contains(days))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
