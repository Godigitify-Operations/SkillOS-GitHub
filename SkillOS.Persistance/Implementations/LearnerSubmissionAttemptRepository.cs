using SkillOS.Domain.Common;
using SkillOS.Domain.Submissions;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class LearnerSubmissionAttemptRepository : BaseRepository<LearnerSubmissionAttempt>, ILearnerSubmissionAttemptRepository
{
    public LearnerSubmissionAttemptRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
