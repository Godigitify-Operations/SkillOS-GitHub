using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Commands.UpdateUserStatus;

public class UpdateUserStatusValidator : LocalizedValidatorBase<UpdateUserStatusCommand>
{
    public UpdateUserStatusValidator()
    {
        NotEmpty(x => x.Id);
    }
}
