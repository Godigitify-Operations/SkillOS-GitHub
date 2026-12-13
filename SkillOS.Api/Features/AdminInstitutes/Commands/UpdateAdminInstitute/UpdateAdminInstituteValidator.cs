using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.UpdateAdminInstitute;

public class UpdateAdminInstituteValidator : LocalizedValidatorBase<UpdateAdminInstituteCommand>
{
    public UpdateAdminInstituteValidator()
    {
        NotEmpty(x => x.Id);
        Include(new InstituteFieldsValidator());
    }
}
