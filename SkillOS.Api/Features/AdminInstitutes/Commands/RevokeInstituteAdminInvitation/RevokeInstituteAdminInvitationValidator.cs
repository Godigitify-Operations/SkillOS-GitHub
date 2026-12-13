using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.RevokeInstituteAdminInvitation;

public class RevokeInstituteAdminInvitationValidator : LocalizedValidatorBase<RevokeInstituteAdminInvitationCommand>
{
    public RevokeInstituteAdminInvitationValidator()
    {
        NotEmpty(x => x.Id);
        NotEmpty(x => x.InvitationId);
    }
}
