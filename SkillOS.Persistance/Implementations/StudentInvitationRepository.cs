using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class StudentInvitationRepository : BaseRepository<StudentInvitation>, IStudentInvitationRepository
{
    public StudentInvitationRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
