using FastEndpoints;

namespace SkillOS.Api.Features.Users;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/Users. Endpoints declare
/// <c>Group&lt;UsersGroup&gt;()</c> and a route relative to <c>/api/users</c>.
/// </summary>
public sealed class UsersGroup : Group
{
    public UsersGroup()
    {
        Configure("api/users", ep => ep.Description(x => x.WithTags("Users")));
    }
}
