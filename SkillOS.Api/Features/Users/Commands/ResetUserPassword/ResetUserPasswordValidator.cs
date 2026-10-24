using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Commands.ResetUserPassword;

public class ResetUserPasswordValidator : LocalizedValidatorBase<ResetUserPasswordCommand>
{
    public ResetUserPasswordValidator()
    {
        NotEmpty(x => x.Id);
        NotEmpty(x => x.NewPassword);
        MinimumLength(x => x.NewPassword, 8);
        MaximumLength(x => x.NewPassword, 128);
    }
}
