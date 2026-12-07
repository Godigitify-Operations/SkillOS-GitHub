using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class InstituteContestIntegrityAlertRepository : BaseRepository<InstituteContestIntegrityAlert>, IInstituteContestIntegrityAlertRepository
{
    public InstituteContestIntegrityAlertRepository(ApplicationDbContext dbContext, UserContext userContext)
        : base(dbContext, userContext)
    {
    }
}
