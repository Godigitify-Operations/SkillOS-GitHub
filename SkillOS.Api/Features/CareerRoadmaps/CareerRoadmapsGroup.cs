using FastEndpoints;

namespace SkillOS.Api.Features.CareerRoadmaps;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/CareerRoadmaps.
/// Endpoints declare <c>Group&lt;CareerRoadmapsGroup&gt;()</c> relative to <c>/api/career-roadmaps</c>.
/// </summary>
public sealed class CareerRoadmapsGroup : Group
{
    public CareerRoadmapsGroup()
    {
        Configure("api/career-roadmaps", ep => ep.Description(x => x.WithTags("Career Roadmaps")));
    }
}
