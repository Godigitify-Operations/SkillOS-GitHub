using SkillOS.Domain.InstituteContests;

namespace SkillOS.Persistance.Interfaces;

public interface IInstituteContestParticipantRepository : IBaseRepository<InstituteContestParticipant>
{
    Task<InstituteContestParticipant> UpdateWithConcurrencyRetryAsync(
        Guid participantId,
        Action<InstituteContestParticipant> update,
        CancellationToken cancellationToken = default);

    Task<bool> TryClaimCompletionAsync(
        Guid participantId,
        DateTime completedAtUtc,
        CancellationToken cancellationToken = default);
}
