using SkillOS.Domain.Common;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class VerificationCodeRepository : BaseRepository<VerificationCode>, IVerificationCodeRepository
{
    public VerificationCodeRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
