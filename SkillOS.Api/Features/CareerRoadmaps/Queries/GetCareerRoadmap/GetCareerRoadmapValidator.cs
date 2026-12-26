using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.CareerRoadmaps.Queries.GetCareerRoadmap;

public class GetCareerRoadmapValidator : LocalizedValidatorBase<GetCareerRoadmapQuery>
{
    public GetCareerRoadmapValidator()
    {
        MaximumLength(x => x.Role, 150);
    }
}
