using FastEndpoints;

namespace SkillOS.Api.Features.SkillPassports;

public sealed class SkillPassportsGroup : Group
{
    public SkillPassportsGroup()
    {
        Configure("api/skill-passports", ep => ep.Description(x => x.WithTags("Skill Passports")));
    }
}
