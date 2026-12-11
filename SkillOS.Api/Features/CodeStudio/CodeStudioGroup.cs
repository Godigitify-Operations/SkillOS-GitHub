using FastEndpoints;

namespace SkillOS.Api.Features.CodeStudio;

public sealed class CodeStudioGroup : Group
{
    public CodeStudioGroup()
    {
        Configure("api/code-studio", ep => ep.Description(x => x.WithTags("CodeStudio")));
    }
}
