using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class MentorInvitationRepository : BaseRepository<MentorInvitation>, IMentorInvitationRepository
{
    public MentorInvitationRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
