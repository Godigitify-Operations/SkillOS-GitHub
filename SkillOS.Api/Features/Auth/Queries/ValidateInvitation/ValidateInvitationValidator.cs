using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Auth.Queries.ValidateInvitation;

public class ValidateInvitationValidator : LocalizedValidatorBase<ValidateInvitationQuery>
{
    public ValidateInvitationValidator()
    {
        NotEmpty(x => x.Token);
    }
}
