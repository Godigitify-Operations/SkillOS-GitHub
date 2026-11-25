using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CohortRepository : BaseRepository<Cohort>, ICohortRepository
{
    public CohortRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
