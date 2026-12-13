using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class InstituteAdminInvitationRepository : BaseRepository<InstituteAdminInvitation>, IInstituteAdminInvitationRepository
{
    public InstituteAdminInvitationRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
