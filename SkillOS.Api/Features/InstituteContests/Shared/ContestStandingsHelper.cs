using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Api.Features.InstituteContests.Shared;

public static class ContestStandingsHelper
{
    /// <summary>
    /// Recalculates a participant's TotalScore (best score per problem) and PenaltySeconds
    /// from all non-deleted submissions in the contest.
    /// </summary>
    public static async Task RecalculateParticipantStandingsAsync(
        IQueryable<InstituteContestSubmission> submissionsQuery,
        InstituteContest contest,
        InstituteContestParticipant participant,
        CancellationToken cancellationToken)
    {
        var allParticipantSubs = await submissionsQuery
            .AsNoTracking()
            .Where(s => s.ContestId == contest.Id && s.ParticipantId == participant.Id && !s.IsDeleted)
            .ToListAsync(cancellationToken);

        var problemGroups = allParticipantSubs.GroupBy(s => s.ProblemId).ToList();
        participant.TotalScore = problemGroups.Sum(g => g.Max(x => x.Score));

        var acceptedPenaltySeconds = 0;
        var wrongAttemptsBeforeAc = 0;
        foreach (var group in problemGroups)
        {
            var firstAc = group
                .Where(s => s.Verdict == "Accepted")
                .OrderBy(s => s.SubmittedAtUtc)
                .FirstOrDefault();
            if (firstAc is null) continue;

            acceptedPenaltySeconds += firstAc.MinutesElapsed * 60;
            wrongAttemptsBeforeAc += group.Count(
                s => s.Verdict != "Accepted"
                  && s.Verdict != "Pending"
                  && s.SubmittedAtUtc < firstAc.SubmittedAtUtc);
        }

        participant.PenaltySeconds = ContestStatusRules.ComputePenaltySeconds(
            contest.ScoringStyle,
            acceptedPenaltySeconds,
            wrongAttemptsBeforeAc);
    }
}
