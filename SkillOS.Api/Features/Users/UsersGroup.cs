using FastEndpoints;

namespace SkillOS.Api.Features.Users;

public sealed class UsersGroup : Group
{
    public UsersGroup()
    {
        Configure("api/users", ep => ep.Description(x => x.WithTags("Users")));
    }
}
