using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class InstituteContestSubmissionRepository : BaseRepository<InstituteContestSubmission>, IInstituteContestSubmissionRepository
{
    public InstituteContestSubmissionRepository(ApplicationDbContext dbContext, UserContext userContext)
        : base(dbContext, userContext)
    {
    }
}
