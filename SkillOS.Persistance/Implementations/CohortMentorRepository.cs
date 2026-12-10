using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CohortMentorRepository : BaseRepository<CohortMentor>, ICohortMentorRepository
{
    public CohortMentorRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
