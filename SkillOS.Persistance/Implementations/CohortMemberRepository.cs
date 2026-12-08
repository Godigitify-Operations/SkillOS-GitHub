using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CohortMemberRepository : BaseRepository<CohortMember>, ICohortMemberRepository
{
    public CohortMemberRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
