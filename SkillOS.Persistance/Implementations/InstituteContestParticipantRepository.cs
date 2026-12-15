using Microsoft.EntityFrameworkCore;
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

    public async Task<InstituteContestParticipant> UpdateWithConcurrencyRetryAsync(
        Guid participantId,
        Action<InstituteContestParticipant> update,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(update);

        const int maxAttempts = 5;
        for (var attempt = 1; attempt <= maxAttempts; attempt++)
        {
            var participant = await context.Set<InstituteContestParticipant>()
                .FirstOrDefaultAsync(p => p.Id == participantId && !p.IsDeleted, cancellationToken);

            if (participant is null)
            {
                throw new InvalidOperationException($"Contest participant {participantId} no longer exists.");
            }

            update(participant);
            SetAuditFields(participant, isUpdate: true);

            try
            {
                await context.SaveChangesAsync(cancellationToken);
                return participant;
            }
            catch (DbUpdateConcurrencyException) when (attempt < maxAttempts)
            {
                context.Entry(participant).State = EntityState.Detached;
                await Task.Delay(TimeSpan.FromMilliseconds(15 * attempt), cancellationToken);
            }
        }

        throw new DbUpdateConcurrencyException(
            $"Could not update contest participant {participantId} after {maxAttempts} concurrency retries.");
    }

    public async Task<bool> TryClaimCompletionAsync(
        Guid participantId,
        DateTime completedAtUtc,
        CancellationToken cancellationToken = default)
    {
        var updatedRows = await context.Set<InstituteContestParticipant>()
            .Where(p => p.Id == participantId
                && !p.IsDeleted
                && p.CompletedAtUtc == null
                && p.State != ContestParticipantState.Cancelled)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(p => p.CompletedAtUtc, completedAtUtc)
                    .SetProperty(p => p.LastActiveAtUtc, completedAtUtc)
                    .SetProperty(p => p.State, p => p.State == ContestParticipantState.Approved ? ContestParticipantState.Active : p.State)
                    .SetProperty(p => p.IntegrityNote, p => p.State == ContestParticipantState.Approved ? "Clean" : p.IntegrityNote),
                cancellationToken);

        return updatedRows > 0;
    }
}
