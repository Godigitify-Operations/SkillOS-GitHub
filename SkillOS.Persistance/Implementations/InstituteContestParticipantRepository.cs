using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class InstituteContestParticipantRepository : BaseRepository<InstituteContestParticipant>, IInstituteContestParticipantRepository
{
    public InstituteContestParticipantRepository(ApplicationDbContext dbContext, UserContext userContext)
        : base(dbContext, userContext)
    {
    }
}
