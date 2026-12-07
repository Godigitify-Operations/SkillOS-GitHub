using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContests;

public sealed class GetInstituteContestsHandler
    : IRequestHandler<GetInstituteContestsQuery, ErrorOr<InstituteContestsPageDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestCohortRepository _contestCohorts;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly IInstituteContestIntegrityAlertRepository _alerts;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetInstituteContestsHandler(
        IInstituteContestRepository contests,
        IInstituteContestCohortRepository contestCohorts,
        IInstituteContestParticipantRepository participants,
        IInstituteContestSubmissionRepository submissions,
        IInstituteContestIntegrityAlertRepository alerts,
        IUserRepository users,
        ILearnerRepository learners,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _contestCohorts = contestCohorts;
        _participants = participants;
        _submissions = submissions;
        _alerts = alerts;
        _users = users;
        _learners = learners;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<InstituteContestsPageDto>> Handle(
        GetInstituteContestsQuery request,
        CancellationToken cancellationToken)
    {
        var universityResult = await InstituteContestTenantHelper.ResolveUniversityIdAsync(
            _userContext,
            _users,
            _localizer,
            cancellationToken);
        if (universityResult.IsError)
        {
            return universityResult.Errors;
        }

        var universityId = universityResult.Value;

        var baseQuery = _contests.Get()
            .AsNoTracking()
            .Where(c => c.UniversityId == universityId && !c.IsDeleted);

        var statusCounts = await baseQuery
            .GroupBy(c => c.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int CountFor(string s) =>
            statusCounts.FirstOrDefault(x => string.Equals(x.Status, s, StringComparison.OrdinalIgnoreCase))?.Count ?? 0;

        var liveParticipants = await _participants.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.Contest != null && !p.Contest.IsDeleted && p.Contest.UniversityId == universityId && p.Contest.Status == "live")
            .CountAsync(cancellationToken);

        var nextUpcomingTitle = await baseQuery
            .Where(c => c.Status == "upcoming")
            .OrderBy(c => c.StartAtUtc)
            .Select(c => c.Title)
            .FirstOrDefaultAsync(cancellationToken);

        var cohortNames = await _contestCohorts.Get()
            .AsNoTracking()
            .Where(cc => !cc.IsDeleted && cc.Contest != null && !cc.Contest.IsDeleted && cc.Contest.UniversityId == universityId && cc.Cohort != null)
            .Select(cc => cc.Cohort!.Name)
            .Distinct()
            .OrderBy(name => name)
            .ToListAsync(cancellationToken);

        var hasPublicContests = await baseQuery.AnyAsync(c => c.Scope == "public", cancellationToken);
        var hasUniversityWideContests = await baseQuery.AnyAsync(
            c => c.Scope != "public" && !c.Cohorts.Any(cc => !cc.IsDeleted),
            cancellationToken);

        var cohortOptions = new List<string>(cohortNames);
        if (hasUniversityWideContests && !cohortOptions.Contains("All Cohorts"))
            cohortOptions.Add("All Cohorts");
        if (hasPublicContests && !cohortOptions.Contains("Public (All Learners)"))
            cohortOptions.Add("Public (All Learners)");

        var summary = new InstituteContestsSummaryDto(
            TotalAll: statusCounts.Sum(x => x.Count),
            LiveCount: CountFor("live"),
            UpcomingCount: CountFor("upcoming"),
            DraftCount: CountFor("draft"),
            EndedCount: CountFor("ended"),
            LiveParticipants: liveParticipants,
            NextUpcomingTitle: nextUpcomingTitle,
            CohortOptions: cohortOptions);

        IQueryable<SkillOS.Domain.InstituteContests.InstituteContest> query = baseQuery
            .AsSplitQuery()
            .Include(c => c.Problems)
            .Include(c => c.Cohorts);

        if (!string.IsNullOrWhiteSpace(request.Status) && !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase))
        {
            var status = request.Status.Trim().ToLowerInvariant();
            query = query.Where(c => c.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(request.Category) && !string.Equals(request.Category, "all", StringComparison.OrdinalIgnoreCase))
        {
            var category = request.Category.Trim().ToLowerInvariant();
            query = query.Where(c => c.Category == category);
        }

        if (!string.IsNullOrWhiteSpace(request.Cohort) && !string.Equals(request.Cohort, "all", StringComparison.OrdinalIgnoreCase))
        {
            var cohort = request.Cohort.Trim();
            if (string.Equals(cohort, "Public (All Learners)", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(c => c.Scope == "public");
            }
            else if (string.Equals(cohort, "All Cohorts", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(c => c.Scope != "public" && !c.Cohorts.Any(cc => !cc.IsDeleted));
            }
            else
            {
                query = query.Where(c => c.Cohorts.Any(cc => !cc.IsDeleted && cc.Cohort != null && cc.Cohort.Name == cohort));
            }
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = $"%{request.Search.Trim()}%";
            query = query.Where(c =>
                EF.Functions.ILike(c.Title, term) ||
                EF.Functions.ILike(c.Code, term) ||
                (c.SeriesName != null && EF.Functions.ILike(c.SeriesName, term)));
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var contests = await query
            .OrderByDescending(c => c.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var contestIds = contests.Select(c => c.Id).ToList();

        var cohortIds = contests
            .SelectMany(c => c.Cohorts)
            .Where(cc => !cc.IsDeleted)
            .Select(cc => cc.CohortId)
            .Distinct()
            .ToList();

        var cohortCounts = cohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.UniversityId == universityId && l.CohortId.HasValue && cohortIds.Contains(l.CohortId.Value))
                .GroupBy(l => l.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        var needsTotalLearners = contests.Any(c =>
            c.Cohorts.All(cc => cc.IsDeleted) &&
            !string.Equals(c.Scope, "public", StringComparison.OrdinalIgnoreCase));

        int? totalInstituteLearners = needsTotalLearners
            ? await _learners.Get()
                .AsNoTracking()
                .CountAsync(l => !l.IsDeleted && l.UniversityId == universityId, cancellationToken)
            : null;

        var participantStats = contestIds.Count == 0
            ? new Dictionary<Guid, (int Total, int Clean)>()
            : (await _participants.Get()
                .AsNoTracking()
                .Where(p => !p.IsDeleted && contestIds.Contains(p.ContestId))
                .GroupBy(p => p.ContestId)
                .Select(g => new
                {
                    ContestId = g.Key,
                    Total = g.Count(),
                    Clean = g.Count(p => p.TabSwitches == 0),
                })
                .ToListAsync(cancellationToken))
                .ToDictionary(x => x.ContestId, x => (x.Total, x.Clean));

        var submissionStats = contestIds.Count == 0
            ? new Dictionary<Guid, (int Total, int Accepted)>()
            : (await _submissions.Get()
                .AsNoTracking()
                .Where(s => !s.IsDeleted && contestIds.Contains(s.ContestId))
                .GroupBy(s => s.ContestId)
                .Select(g => new
                {
                    ContestId = g.Key,
                    Total = g.Count(),
                    Accepted = g.Count(s => s.Verdict == "Accepted"),
                })
                .ToListAsync(cancellationToken))
                .ToDictionary(x => x.ContestId, x => (x.Total, x.Accepted));

        var alertStats = contestIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _alerts.Get()
                .AsNoTracking()
                .Where(a => !a.IsDeleted && !a.IsResolved && contestIds.Contains(a.ContestId))
                .GroupBy(a => a.ContestId)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        var items = contests
            .Select(c =>
            {
                participantStats.TryGetValue(c.Id, out var pStat);
                submissionStats.TryGetValue(c.Id, out var sStat);
                alertStats.TryGetValue(c.Id, out var flaggedCount);

                var metrics = new ContestAggregateMetrics(
                    ActiveCount: pStat.Total,
                    CleanParticipantsCount: pStat.Clean,
                    SubmissionsCount: sStat.Total,
                    AcceptedCount: sStat.Accepted,
                    FlaggedCount: flaggedCount);

                return InstituteContestMapper.ToDto(c, cohortCounts, metrics, totalInstituteLearners);
            })
            .ToList();

        return new InstituteContestsPageDto(items, totalCount, page, pageSize, summary);
    }
}
