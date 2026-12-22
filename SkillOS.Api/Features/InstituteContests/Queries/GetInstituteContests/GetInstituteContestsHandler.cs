using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContests;

public sealed class GetInstituteContestsHandler
    : IRequestHandler<GetInstituteContestsQuery, ErrorOr<InstituteContestsPageDto>>
{
    /// <summary>`Sort` value: most recently created first (the default).</summary>
    public const string SortNewest = "newest";

    /// <summary>`Sort` value: soonest start first — what a "next up" list wants.</summary>
    public const string SortStartAt = "startAt";

    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestCohortRepository _contestCohorts;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly IInstituteContestIntegrityAlertRepository _alerts;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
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
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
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
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<InstituteContestsPageDto>> Handle(
        GetInstituteContestsQuery request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteContestTenantHelper.ResolveTenantContextAsync(
            _userContext,
            _users,
            _userRoles,
            _localizer,
            cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;
        Guid? filterUniversityId = tenant.IsSuperAdmin ? request.UniversityId : tenant.UniversityId;
        var batchScope = await _instructorBatchScope.ResolveAsync(filterUniversityId, cancellationToken);
        var batchLearnerUserIds = batchScope.AssignedLearnerUserIds;

        var baseQuery = _contests.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted && (filterUniversityId.HasValue ? c.UniversityId == filterUniversityId.Value : tenant.IsSuperAdmin));

        if (batchScope.IsBatchScoped)
        {
            baseQuery = baseQuery.Where(c =>
                !c.Cohorts.Any(cc => !cc.IsDeleted) ||
                c.Cohorts.Any(cc => !cc.IsDeleted && batchScope.AssignedCohortIds.Contains(cc.CohortId)));
        }

        var nowUtc = DateTime.UtcNow;
        var graceMinutes = ContestStatusRules.DefaultGracePeriodMinutes;

        var statusCounts = await baseQuery
            .Select(c =>
                c.Status == "draft" ? "draft" :
                c.Status == "ended" || nowUtc >= (c.EndAtUtc ?? c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? graceMinutes : 0))) ? "ended" :
                c.Status == "upcoming" && nowUtc < c.StartAtUtc ? "upcoming" :
                c.Status == "live" || c.Status == "upcoming" ? "live" :
                c.Status)
            .GroupBy(s => s)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int CountFor(string s) =>
            statusCounts.FirstOrDefault(x => string.Equals(x.Status, s, StringComparison.OrdinalIgnoreCase))?.Count ?? 0;

        var totalAll = statusCounts.Sum(x => x.Count);

        var liveParticipants = await _participants.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted
                     && p.Contest != null
                     && !p.Contest.IsDeleted
                     && (filterUniversityId.HasValue ? p.Contest.UniversityId == filterUniversityId.Value : tenant.IsSuperAdmin)
                     && (!batchScope.IsBatchScoped || (
                         batchLearnerUserIds!.Contains(p.UserId) &&
                         (!p.Contest.Cohorts.Any(cc => !cc.IsDeleted) ||
                          p.Contest.Cohorts.Any(cc => !cc.IsDeleted && batchScope.AssignedCohortIds.Contains(cc.CohortId)))))
                     && p.Contest.Status != "draft"
                     && p.Contest.Status != "ended"
                     && (p.Contest.Status == "live" || (p.Contest.Status == "upcoming" && nowUtc >= p.Contest.StartAtUtc))
                     && nowUtc < (p.Contest.EndAtUtc ?? p.Contest.StartAtUtc.AddMinutes(p.Contest.DurationMinutes + (p.Contest.GracePeriodEnabled ? graceMinutes : 0))))
            .CountAsync(cancellationToken);

        var nextUpcomingTitle = await baseQuery
            .Where(c => c.Status == "upcoming"
                     && nowUtc < c.StartAtUtc
                     && nowUtc < (c.EndAtUtc ?? c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? graceMinutes : 0))))
            .OrderBy(c => c.StartAtUtc)
            .Select(c => c.Title)
            .FirstOrDefaultAsync(cancellationToken);

        var cohortNames = await _contestCohorts.Get()
            .AsNoTracking()
            .Where(cc => !cc.IsDeleted
                      && cc.Contest != null
                      && !cc.Contest.IsDeleted
                      && (filterUniversityId.HasValue ? cc.Contest.UniversityId == filterUniversityId.Value : tenant.IsSuperAdmin)
                      && (!batchScope.IsBatchScoped || batchScope.AssignedCohortIds.Contains(cc.CohortId))
                      && cc.Cohort != null)
            .Select(cc => cc.Cohort!.Name)
            .Distinct()
            .OrderBy(name => name)
            .ToListAsync(cancellationToken);

        var hasGlobalContests = await baseQuery.AnyAsync(c => !c.UniversityId.HasValue, cancellationToken);
        var hasPublicContests = await baseQuery.AnyAsync(c => c.UniversityId.HasValue && c.Scope == "public", cancellationToken);
        var hasUniversityWideContests = await baseQuery.AnyAsync(
            c => c.UniversityId.HasValue && c.Scope != "public" && !c.Cohorts.Any(cc => !cc.IsDeleted),
            cancellationToken);

        var cohortOptions = new List<string>(cohortNames);
        if (hasGlobalContests && !cohortOptions.Contains("Global Contest"))
            cohortOptions.Add("Global Contest");
        if (hasUniversityWideContests && !cohortOptions.Contains("All Cohorts"))
            cohortOptions.Add("All Cohorts");
        if (hasPublicContests && !cohortOptions.Contains("Public (All Learners)"))
            cohortOptions.Add("Public (All Learners)");

        var cohortTargetedEnrolled = await baseQuery
            .SelectMany(c => c.Cohorts
                .Where(cc => !cc.IsDeleted && (!batchScope.IsBatchScoped || batchScope.AssignedCohortIds.Contains(cc.CohortId)))
                .Select(cc => new { ContestId = c.Id, cc.CohortId })
                .Distinct())
            .Join(
                _learners.Get().AsNoTracking().Where(l => !l.IsDeleted && l.CohortId.HasValue),
                cc => cc.CohortId,
                l => l.CohortId!.Value,
                (cc, l) => new { l.UniversityId })
            .Where(x => !filterUniversityId.HasValue || x.UniversityId == filterUniversityId.Value)
            .CountAsync(cancellationToken);

        var globalPublicEnrolled = await _participants.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted
                     && p.Contest != null
                     && !p.Contest.IsDeleted
                     && (filterUniversityId.HasValue ? p.Contest.UniversityId == filterUniversityId.Value : tenant.IsSuperAdmin)
                     && (!batchScope.IsBatchScoped || batchLearnerUserIds!.Contains(p.UserId))
                     && !p.Contest.Cohorts.Any(cc => !cc.IsDeleted)
                     && (!p.Contest.UniversityId.HasValue || p.Contest.Scope == "public"))
            .CountAsync(cancellationToken);

        var universityWideEnrolled = await baseQuery
            .Where(c => c.UniversityId.HasValue
                     && c.Scope != "public"
                     && !c.Cohorts.Any(cc => !cc.IsDeleted))
            .Join(
                _learners.Get().AsNoTracking().Where(l => !l.IsDeleted && l.UniversityId.HasValue && (!batchScope.IsBatchScoped || batchLearnerUserIds!.Contains(l.UserId))),
                c => c.UniversityId!.Value,
                l => l.UniversityId!.Value,
                (c, l) => c.Id)
            .CountAsync(cancellationToken);

        var totalEnrolled = cohortTargetedEnrolled + globalPublicEnrolled + universityWideEnrolled;

        var contestParticipantTotals = await _participants.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted
                     && p.Contest != null
                     && !p.Contest.IsDeleted
                     && (filterUniversityId.HasValue ? p.Contest.UniversityId == filterUniversityId.Value : tenant.IsSuperAdmin)
                     && (!batchScope.IsBatchScoped || (
                         batchLearnerUserIds!.Contains(p.UserId) &&
                         (!p.Contest.Cohorts.Any(cc => !cc.IsDeleted) ||
                          p.Contest.Cohorts.Any(cc => !cc.IsDeleted && batchScope.AssignedCohortIds.Contains(cc.CohortId))))))
            .GroupBy(p => p.ContestId)
            .Select(g => new
            {
                ContestId = g.Key,
                Total = g.Count(),
                CandidateClean = g.Count(p =>
                    p.TabSwitches == 0
                    && p.State != SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled),
            })
            .ToListAsync(cancellationToken);

        var alertedCandidateCounts = contestParticipantTotals.Count == 0
            ? new Dictionary<Guid, int>()
            : await _alerts.Get()
                .AsNoTracking()
                .Where(a => !a.IsDeleted
                         && !a.IsResolved
                         && a.Participant != null
                         && !a.Participant.IsDeleted
                         && (!batchScope.IsBatchScoped || batchLearnerUserIds!.Contains(a.Participant.UserId))
                         && a.Participant.TabSwitches == 0
                         && a.Participant.State != SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled
                         && a.Contest != null
                         && !a.Contest.IsDeleted
                         && (filterUniversityId.HasValue ? a.Contest.UniversityId == filterUniversityId.Value : tenant.IsSuperAdmin))
                .GroupBy(a => a.ContestId)
                .Select(g => new { ContestId = g.Key, Count = g.Select(a => a.ParticipantId).Distinct().Count() })
                .ToDictionaryAsync(x => x.ContestId, x => x.Count, cancellationToken);

        var avgIntegrity = contestParticipantTotals.Count == 0
            ? 100.0
            : Math.Round(
                contestParticipantTotals.Average(x =>
                {
                    alertedCandidateCounts.TryGetValue(x.ContestId, out var alertedCount);
                    var clean = Math.Max(0, x.CandidateClean - alertedCount);
                    return 100.0 * clean / x.Total;
                }),
                1);

        var summary = new InstituteContestsSummaryDto(
            TotalAll: totalAll,
            LiveCount: CountFor("live"),
            UpcomingCount: CountFor("upcoming"),
            DraftCount: CountFor("draft"),
            EndedCount: CountFor("ended"),
            LiveParticipants: liveParticipants,
            TotalEnrolled: totalEnrolled,
            AvgIntegrity: avgIntegrity,
            NextUpcomingTitle: nextUpcomingTitle,
            CohortOptions: cohortOptions);

        IQueryable<SkillOS.Domain.InstituteContests.InstituteContest> query = baseQuery
            .AsSplitQuery()
            .Include(c => c.Problems)
            .Include(c => c.Cohorts);

        if (!string.IsNullOrWhiteSpace(request.Status) && !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase))
        {
            var status = request.Status.Trim().ToLowerInvariant();
            query = status switch
            {
                "draft" => query.Where(c => c.Status == "draft"),
                "ended" => query.Where(c => c.Status == "ended"
                    || (c.Status != "draft"
                        && nowUtc >= (c.EndAtUtc ?? c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? graceMinutes : 0))))),
                "upcoming" => query.Where(c => c.Status == "upcoming"
                    && nowUtc < c.StartAtUtc
                    && nowUtc < (c.EndAtUtc ?? c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? graceMinutes : 0)))),
                "live" => query.Where(c => (c.Status == "live" || (c.Status == "upcoming" && nowUtc >= c.StartAtUtc))
                    && nowUtc < (c.EndAtUtc ?? c.StartAtUtc.AddMinutes(c.DurationMinutes + (c.GracePeriodEnabled ? graceMinutes : 0)))),
                _ => query.Where(c => c.Status == status),
            };
        }

        if (!string.IsNullOrWhiteSpace(request.Category) && !string.Equals(request.Category, "all", StringComparison.OrdinalIgnoreCase))
        {
            var category = request.Category.Trim().ToLowerInvariant();
            query = query.Where(c => c.Category == category);
        }

        if (!string.IsNullOrWhiteSpace(request.Cohort) && !string.Equals(request.Cohort, "all", StringComparison.OrdinalIgnoreCase))
        {
            var cohort = request.Cohort.Trim();
            if (string.Equals(cohort, "Global Contest", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(c => !c.UniversityId.HasValue);
            }
            else if (string.Equals(cohort, "Public (All Learners)", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(c => c.UniversityId.HasValue && c.Scope == "public");
            }
            else if (string.Equals(cohort, "All Cohorts", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(c => c.UniversityId.HasValue && c.Scope != "public" && !c.Cohorts.Any(cc => !cc.IsDeleted));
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

        var ordered = string.Equals(request.Sort, SortStartAt, StringComparison.OrdinalIgnoreCase)
            ? query.OrderBy(c => c.StartAtUtc).ThenBy(c => c.Id)
            : query.OrderByDescending(c => c.CreatedAt).ThenBy(c => c.Id);

        var contests = await ordered
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var contestIds = contests.Select(c => c.Id).ToList();

        var pageCohortIds = contests
            .SelectMany(c => c.Cohorts.Where(cc => !cc.IsDeleted).Select(cc => cc.CohortId))
            .Distinct()
            .ToList();

        var pageCohortCounts = pageCohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.IsActive && l.User != null && !l.User.IsDeleted && l.User.IsActive && l.CohortId.HasValue && pageCohortIds.Contains(l.CohortId.Value)
                         && (!batchScope.IsBatchScoped || batchScope.AssignedCohortIds.Contains(l.CohortId.Value))
                         && (!filterUniversityId.HasValue || l.UniversityId == filterUniversityId.Value))
                .GroupBy(l => l.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        var pageUniversityIds = contests
            .Where(c => c.UniversityId.HasValue
                     && !c.Cohorts.Any(cc => !cc.IsDeleted)
                     && !string.Equals(c.Scope, "public", StringComparison.OrdinalIgnoreCase))
            .Select(c => c.UniversityId!.Value)
            .Distinct()
            .ToList();

        var pageUniversityLearnerCounts = pageUniversityIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.IsActive && l.User != null && !l.User.IsDeleted && l.User.IsActive && l.UniversityId.HasValue && pageUniversityIds.Contains(l.UniversityId.Value)
                         && (!batchScope.IsBatchScoped || batchLearnerUserIds!.Contains(l.UserId)))
                .GroupBy(l => l.UniversityId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        Dictionary<Guid, (int Total, int Clean)> pageParticipantStats;
        if (contestIds.Count == 0)
        {
            pageParticipantStats = new Dictionary<Guid, (int Total, int Clean)>();
        }
        else
        {
            var pageTotals = await _participants.Get()
                .AsNoTracking()
                .Where(p => !p.IsDeleted && contestIds.Contains(p.ContestId)
                         && (!batchScope.IsBatchScoped || batchLearnerUserIds!.Contains(p.UserId)))
                .GroupBy(p => p.ContestId)
                .Select(g => new
                {
                    ContestId = g.Key,
                    Total = g.Count(),
                    CandidateClean = g.Count(p =>
                        p.TabSwitches == 0
                        && p.State != SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled),
                })
                .ToListAsync(cancellationToken);

            var pageAlertedClean = await _alerts.Get()
                .AsNoTracking()
                .Where(a => !a.IsDeleted
                         && !a.IsResolved
                         && contestIds.Contains(a.ContestId)
                         && a.Participant != null
                         && !a.Participant.IsDeleted
                         && (!batchScope.IsBatchScoped || batchLearnerUserIds!.Contains(a.Participant.UserId))
                         && a.Participant.TabSwitches == 0
                         && a.Participant.State != SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled)
                .GroupBy(a => a.ContestId)
                .Select(g => new { ContestId = g.Key, Count = g.Select(a => a.ParticipantId).Distinct().Count() })
                .ToDictionaryAsync(x => x.ContestId, x => x.Count, cancellationToken);

            pageParticipantStats = pageTotals.ToDictionary(
                x => x.ContestId,
                x =>
                {
                    pageAlertedClean.TryGetValue(x.ContestId, out var alerted);
                    return (x.Total, Math.Max(0, x.CandidateClean - alerted));
                });
        }

        var submissionStats = contestIds.Count == 0
            ? new Dictionary<Guid, (int Total, int Accepted)>()
            : (await _submissions.Get()
                .AsNoTracking()
                .Where(s => !s.IsDeleted && contestIds.Contains(s.ContestId)
                         && (!batchScope.IsBatchScoped || batchLearnerUserIds!.Contains(s.UserId)))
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
                .Where(a => !a.IsDeleted && !a.IsResolved && contestIds.Contains(a.ContestId)
                         && (!batchScope.IsBatchScoped || (a.Participant != null && batchLearnerUserIds!.Contains(a.Participant.UserId))))
                .GroupBy(a => a.ContestId)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        var items = contests
            .Select(c =>
            {
                pageParticipantStats.TryGetValue(c.Id, out var pStat);
                submissionStats.TryGetValue(c.Id, out var sStat);
                alertStats.TryGetValue(c.Id, out var flaggedCount);

                var metrics = new ContestAggregateMetrics(
                    ActiveCount: pStat.Total,
                    CleanParticipantsCount: pStat.Clean,
                    SubmissionsCount: sStat.Total,
                    AcceptedCount: sStat.Accepted,
                    FlaggedCount: flaggedCount);

                int? instituteLearners = c.UniversityId.HasValue
                    && pageUniversityLearnerCounts.TryGetValue(c.UniversityId.Value, out var count)
                    ? count
                    : null;

                return InstituteContestMapper.ToDto(c, pageCohortCounts, metrics, instituteLearners);
            })
            .ToList();

        return new InstituteContestsPageDto(items, totalCount, page, pageSize, summary);
    }
}
