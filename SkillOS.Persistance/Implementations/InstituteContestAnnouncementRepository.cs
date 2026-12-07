using SkillOS.Domain.Common;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class InstituteContestAnnouncementRepository : BaseRepository<InstituteContestAnnouncement>, IInstituteContestAnnouncementRepository
{
    public InstituteContestAnnouncementRepository(ApplicationDbContext dbContext, UserContext userContext)
        : base(dbContext, userContext)
    {
    }
}
