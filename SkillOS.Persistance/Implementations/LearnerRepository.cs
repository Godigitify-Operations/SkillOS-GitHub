using SkillOS.Domain.Common;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class LearnerRepository : BaseRepository<Learner>, ILearnerRepository
{
    public LearnerRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
