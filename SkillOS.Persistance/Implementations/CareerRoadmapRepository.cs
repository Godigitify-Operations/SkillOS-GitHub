using SkillOS.Domain.Catalog;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CareerRoadmapRepository : BaseRepository<CareerRoadmap>, ICareerRoadmapRepository
{
    public CareerRoadmapRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
