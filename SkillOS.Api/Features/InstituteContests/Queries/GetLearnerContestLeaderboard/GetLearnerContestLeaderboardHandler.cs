using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContestLeaderboard;

public sealed class GetLearnerContestLeaderboardHandler
    : IRequestHandler<GetLearnerContestLeaderboardQuery, ErrorOr<LearnerLeaderboardPageDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly ILearnerRepository _learners;
    private readonly UserContext _userContext;

    public GetLearnerContestLeaderboardHandler(
        IInstituteContestRepository contests,
        IInstituteContestParticipantRepository participants,
        IInstituteContestSubmissionRepository submissions,
        ILearnerRepository learners,
        UserContext userContext)
    {
        _contests = contests;
        _participants = participants;
        _submissions = submissions;
        _learners = learners;
        _userContext = userContext;
    }

    public async Task<ErrorOr<LearnerLeaderboardPageDto>> Handle(
        GetLearnerContestLeaderboardQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        var learner = userId == Guid.Empty
            ? null
            : await _learners.Get()
                .AsNoTracking()
                .FirstOrDefaultAsync(l => l.UserId == userId && !l.IsDeleted, cancellationToken);

        var universityId = learner?.UniversityId;
        var cohortId = learner?.CohortId;

        var visibleContests = await _contests.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted
                     && c.Status != "draft"
                     && (c.Scope == "public"
                         || (userId != Guid.Empty && c.Participants.Any(p => p.UserId == userId && !p.IsDeleted))
                         || (universityId.HasValue
                             && c.UniversityId == universityId.Value
                             && (!c.Cohorts.Any(cc => !cc.IsDeleted)
                                 || (cohortId.HasValue && c.Cohorts.Any(cc => !cc.IsDeleted && cc.CohortId == cohortId.Value))))))
            .OrderByDescending(c => c.StartAtUtc)
            .Select(c => new
            {
                c.Id,
                c.Slug,
                c.Title,
                c.AnonymousHandles,
            })
            .ToListAsync(cancellationToken);

        var contestOptions = visibleContests
            .Select(c => new LearnerLeaderboardContestOptionDto(c.Id, c.Slug, c.Title))
            .ToList();

        // A public leaderboard must be scoped to one contest. Combining unrelated contest
        // scores produces meaningless ranks. The MineOnly mode is used for the learner's
        // own per-contest placements on dashboards and contest cards.
        if (!request.ContestId.HasValue && !request.MineOnly)
        {
            return new LearnerLeaderboardPageDto(
                Rows: Array.Empty<LearnerLeaderboardRowDto>(),
                ContestOptions: contestOptions);
        }

        var contestIds = request.ContestId.HasValue
            ? visibleContests.Where(c => c.Id == request.ContestId.Value).Select(c => c.Id).ToList()
            : visibleContests.Select(c => c.Id).ToList();

        if (contestIds.Count == 0)
        {
            return new LearnerLeaderboardPageDto(
                Rows: Array.Empty<LearnerLeaderboardRowDto>(),
                ContestOptions: contestOptions);
        }

        var contestLookup = visibleContests.ToDictionary(c => c.Id);

        var participants = await _participants.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted && contestIds.Contains(p.ContestId))
            .ToListAsync(cancellationToken);

        var participantIds = participants.Select(p => p.Id).ToList();
        var acceptedProblemCounts = participantIds.Count == 0
            ? new Dictionary<Guid, int>()
            : (await _submissions.Get()
                .AsNoTracking()
                .Where(s => !s.IsDeleted && participantIds.Contains(s.ParticipantId) && s.Verdict == "Accepted")
                .Select(s => new { s.ParticipantId, s.ProblemId })
                .Distinct()
                .ToListAsync(cancellationToken))
                .GroupBy(x => x.ParticipantId)
                .ToDictionary(g => g.Key, g => g.Count());

        IEnumerable<SkillOS.Domain.InstituteContests.InstituteContestParticipant> filteredParticipants = participants;

        if (request.MineOnly)
        {
            filteredParticipants = filteredParticipants.Where(p => p.UserId == userId);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim();
            filteredParticipants = filteredParticipants.Where(p =>
            {
                var isSelf = userId != Guid.Empty && p.UserId == userId;
                contestLookup.TryGetValue(p.ContestId, out var c);
                var isAnonymous = c?.AnonymousHandles ?? false;

                return ((!isAnonymous || isSelf)
                        && p.StudentNameSnapshot.Contains(term, StringComparison.OrdinalIgnoreCase))
                    || (isSelf && p.RollNumberSnapshot.Contains(term, StringComparison.OrdinalIgnoreCase))
                    || (c is not null && c.Title.Contains(term, StringComparison.OrdinalIgnoreCase));
            });
        }

        var rankByParticipantId = participants
            .GroupBy(p => p.ContestId)
            .SelectMany(group => group
                .OrderByDescending(p => p.TotalScore)
                .ThenBy(p => p.PenaltySeconds)
                .ThenBy(p => p.JoinedAtUtc)
                .Select((p, idx) => new { p.Id, Rank = idx + 1 }))
            .ToDictionary(x => x.Id, x => x.Rank);

        var ordered = filteredParticipants
            .OrderByDescending(p => p.TotalScore)
            .ThenBy(p => p.PenaltySeconds)
            .ThenBy(p => p.JoinedAtUtc)
            .ToList();

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var totalCount = ordered.Count;

        var paged = ordered
            .Skip((page - 1) * pageSize)
            .Take(pageSize);

        var rowsToReturn = (page == 1
                ? paged.Concat(ordered.Where(p => p.UserId == userId)).DistinctBy(p => p.Id)
                : paged)
            .ToList();

        var rows = rowsToReturn.Select((p, index) =>
        {
            contestLookup.TryGetValue(p.ContestId, out var contest);
            var anonymous = contest?.AnonymousHandles ?? false;
            var contestRank = rankByParticipantId.TryGetValue(p.Id, out var r) ? r : index + 1;
            var isSelf = userId != Guid.Empty && p.UserId == userId;
            var displayName = anonymous && !isSelf
                ? $"Participant #{contestRank}"
                : (string.IsNullOrWhiteSpace(p.StudentNameSnapshot) ? "Learner" : p.StudentNameSnapshot);
            var rollNumber = !isSelf || string.IsNullOrWhiteSpace(p.RollNumberSnapshot)
                ? "—"
                : p.RollNumberSnapshot;

            return new LearnerLeaderboardRowDto(
                Rank: contestRank,
                ParticipantId: p.Id,
                StudentName: displayName,
                RollNumber: rollNumber,
                ContestId: p.ContestId,
                ContestSlug: contest?.Slug ?? string.Empty,
                ContestTitle: contest?.Title ?? string.Empty,
                SolvedCount: acceptedProblemCounts.TryGetValue(p.Id, out var solved) ? solved : 0,
                PenaltySeconds: p.PenaltySeconds,
                TotalScore: p.TotalScore,
                IsCurrentUser: userId != Guid.Empty && p.UserId == userId);
        }).ToList();

        return new LearnerLeaderboardPageDto(
            Rows: rows,
            ContestOptions: contestOptions,
            TotalCount: totalCount,
            Page: page,
            PageSize: pageSize);
    }
}
