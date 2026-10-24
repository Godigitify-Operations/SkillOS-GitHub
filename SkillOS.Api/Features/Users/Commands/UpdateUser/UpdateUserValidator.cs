using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Commands.UpdateUser;

public class UpdateUserValidator : LocalizedValidatorBase<UpdateUserCommand>
{
    public UpdateUserValidator()
    {
        NotEmpty(x => x.Id);
        NotEmpty(x => x.UserName);
        MaximumLength(x => x.UserName, 256);

        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        MaximumLength(x => x.Email, 256);
        MaximumLength(x => x.Phone, 20);
    }
}
