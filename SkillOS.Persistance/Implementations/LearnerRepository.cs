using Microsoft.EntityFrameworkCore;
using Npgsql;
using SkillOS.Domain.Common;
using SkillOS.Domain.User;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class LearnerRepository : BaseRepository<Learner>, ILearnerRepository
{
    public LearnerRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }

    public async Task<Learner?> CreateOrGetExistingByUserIdAsync(Learner learner, CancellationToken cancellationToken = default)
    {
        try
        {
            await AddAsync(learner, cancellationToken);
            return learner;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            context.Entry(learner).State = EntityState.Detached;
            return await context.Learners
                .AsNoTracking()
                .Include(l => l.Course)
                .Include(l => l.Institution)
                .Include(l => l.University)
                .Include(l => l.TargetRole)
                .FirstOrDefaultAsync(l => l.UserId == learner.UserId, cancellationToken);
        }
    }

    public void StageUpdate(Learner learner)
    {
        SetAuditFields(learner, isUpdate: true);
        context.Learners.Update(learner);
    }
}
