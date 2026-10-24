using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Commands.CreateUser;

public class CreateUserValidator : LocalizedValidatorBase<CreateUserCommand>
{
    public CreateUserValidator()
    {
        NotEmpty(x => x.UserName);
        MaximumLength(x => x.UserName, 256);

        NotEmpty(x => x.Password);
        MinimumLength(x => x.Password, 8);
        MaximumLength(x => x.Password, 128);

        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        MaximumLength(x => x.Email, 256);
        MaximumLength(x => x.Phone, 20);
    }
}
