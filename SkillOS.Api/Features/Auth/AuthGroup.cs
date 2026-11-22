using FastEndpoints;

namespace SkillOS.Api.Features.Auth;

public sealed class AuthGroup : Group
{
    public AuthGroup()
    {
        Configure("api/auth", ep => ep.Description(x => x.WithTags("Auth")));
    }
}
