using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class InstituteContestRepository : BaseRepository<InstituteContest>, IInstituteContestRepository
{
    public InstituteContestRepository(ApplicationDbContext dbContext, UserContext userContext)
        : base(dbContext, userContext)
    {
    }
}
