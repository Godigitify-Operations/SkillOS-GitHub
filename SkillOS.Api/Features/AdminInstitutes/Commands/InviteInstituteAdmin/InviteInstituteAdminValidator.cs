using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.InviteInstituteAdmin;

public class InviteInstituteAdminValidator : LocalizedValidatorBase<InviteInstituteAdminCommand>
{
    public InviteInstituteAdminValidator()
    {
        NotEmpty(x => x.Id);
        Include(new InstituteAdminInviteFieldsValidator());
        Include(new InstituteAdminInviteCommandBaseValidator());
    }
}
