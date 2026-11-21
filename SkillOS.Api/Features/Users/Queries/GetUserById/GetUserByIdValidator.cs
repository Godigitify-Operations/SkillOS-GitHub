using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Queries.GetUserById;

public class GetUserByIdValidator : LocalizedValidatorBase<GetUserByIdQuery>
{
    public GetUserByIdValidator()
    {
        NotEmpty(x => x.Id);
    }
}
