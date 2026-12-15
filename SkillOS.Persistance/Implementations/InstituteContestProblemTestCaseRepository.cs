using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class InstituteContestProblemTestCaseRepository : BaseRepository<InstituteContestProblemTestCase>, IInstituteContestProblemTestCaseRepository
{
    public InstituteContestProblemTestCaseRepository(ApplicationDbContext dbContext, UserContext userContext)
        : base(dbContext, userContext)
    {
    }
}
