using FastEndpoints;

namespace SkillOS.Api.Features.Programmes;

public sealed class ProgrammesGroup : Group
{
    public ProgrammesGroup()
    {
        Configure("api/institute/programmes", ep => ep.Description(x => x.WithTags("Programmes")));
    }
}
