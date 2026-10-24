using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Commands.DeleteUser;

public class DeleteUserValidator : LocalizedValidatorBase<DeleteUserCommand>
{
    public DeleteUserValidator()
    {
        NotEmpty(x => x.Id);
    }
}
