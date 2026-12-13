using FluentValidation;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.ResendInstituteAdminInvitation;

public class ResendInstituteAdminInvitationValidator : LocalizedValidatorBase<ResendInstituteAdminInvitationCommand>
{
    public ResendInstituteAdminInvitationValidator()
    {
        NotEmpty(x => x.Id);
        NotEmpty(x => x.InvitationId);
        RuleFor(x => x.ExpiresInDays)
            .Must(days => InstituteAdminInviteHelper.AllowedExpiryDays.Contains(days))
            .WithErrorCode(ErrorCodes.Validation.InvalidFormat);
    }
}
