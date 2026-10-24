using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Users.Queries;

public class GetUserByIdValidator : LocalizedValidatorBase<GetUserByIdQuery>
{
    public GetUserByIdValidator()
    {
        NotEmpty(x => x.Id);
    }
}
