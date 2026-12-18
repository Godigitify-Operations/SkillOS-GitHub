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

        var baseQuery = _contests.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted && (filterUniversityId.HasValue ? c.UniversityId == filterUniversityId.Value : tenant.IsSuperAdmin));

        var nowUtc = DateTime.UtcNow;
        var contestStatuses = await baseQuery
            .Select(c => new
            {
                c.Id,
                c.Title,
                c.Status,
                c.StartAtUtc,
                c.EndAtUtc,
                c.DurationMinutes,
                c.GracePeriodEnabled,
            })
            .ToListAsync(cancellationToken);

        var resolvedContests = contestStatuses
            .Select(c => new
            {
                c.Id,
                c.Title,
                c.StartAtUtc,
                EffectiveStatus = ContestStatusRules.ResolveEffectiveStatus(
                    c.Status,
                    c.StartAtUtc,
                    c.EndAtUtc,
                    c.DurationMinutes,
                    c.GracePeriodEnabled,
                    nowUtc),
            })
            .ToList();

        int CountFor(string s) =>
            resolvedContests.Count(x => string.Equals(x.EffectiveStatus, s, StringComparison.OrdinalIgnoreCase));

        var liveContestIds = resolvedContests
            .Where(x => string.Equals(x.EffectiveStatus, "live", StringComparison.OrdinalIgnoreCase))
            .Select(x => x.Id)
            .ToList();

        var liveParticipants = liveContestIds.Count == 0
            ? 0
            : await _participants.Get()
                .AsNoTracking()
                .Where(p => !p.IsDeleted && liveContestIds.Contains(p.ContestId))
                .CountAsync(cancellationToken);

        var nextUpcomingTitle = resolvedContests
            .Where(x => string.Equals(x.EffectiveStatus, "upcoming", StringComparison.OrdinalIgnoreCase))
            .OrderBy(x => x.StartAtUtc)
            .Select(x => x.Title)
            .FirstOrDefault();

        var cohortNames = await _contestCohorts.Get()
            .AsNoTracking()
            .Where(cc => !cc.IsDeleted
                      && cc.Contest != null
                      && !cc.Contest.IsDeleted
                      && (filterUniversityId.HasValue ? cc.Contest.UniversityId == filterUniversityId.Value : tenant.IsSuperAdmin)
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
                .Where(cc => !cc.IsDeleted)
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
                     && !p.Contest.Cohorts.Any(cc => !cc.IsDeleted)
                     && (!p.Contest.UniversityId.HasValue || p.Contest.Scope == "public"))
            .CountAsync(cancellationToken);

        var universityWideEnrolled = await baseQuery
            .Where(c => c.UniversityId.HasValue
                     && c.Scope != "public"
                     && !c.Cohorts.Any(cc => !cc.IsDeleted))
            .Join(
                _learners.Get().AsNoTracking().Where(l => !l.IsDeleted && l.UniversityId.HasValue),
                c => c.UniversityId!.Value,
                l => l.UniversityId!.Value,
                (c, l) => c.Id)
            .CountAsync(cancellationToken);

        var totalEnrolled = cohortTargetedEnrolled + globalPublicEnrolled + universityWideEnrolled;

        var avgIntegrityRaw = await _participants.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted
                     && p.Contest != null
                     && !p.Contest.IsDeleted
                     && (filterUniversityId.HasValue ? p.Contest.UniversityId == filterUniversityId.Value : tenant.IsSuperAdmin))
            .GroupBy(p => p.ContestId)
            .Select(g => (double?)(100.0 * g.Count(p =>
                p.TabSwitches == 0
                && p.State != SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled
                && !_alerts.Get().Any(a => !a.IsDeleted && !a.IsResolved && a.ParticipantId == p.Id)) / g.Count()))
            .AverageAsync(cancellationToken);
        var avgIntegrity = avgIntegrityRaw.HasValue
            ? Math.Round(avgIntegrityRaw.Value, 1)
            : 100.0;

        var summary = new InstituteContestsSummaryDto(
            TotalAll: resolvedContests.Count,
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
            var matchingIds = resolvedContests
                .Where(x => string.Equals(x.EffectiveStatus, status, StringComparison.OrdinalIgnoreCase))
                .Select(x => x.Id)
                .ToList();
            query = query.Where(c => matchingIds.Contains(c.Id));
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
                .Where(l => !l.IsDeleted && l.IsActive && l.User != null && !l.User.IsDeleted && l.User.IsActive && l.UniversityId.HasValue && pageUniversityIds.Contains(l.UniversityId.Value))
                .GroupBy(l => l.UniversityId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        var pageParticipantStats = contestIds.Count == 0
            ? new Dictionary<Guid, (int Total, int Clean)>()
            : (await _participants.Get()
                .AsNoTracking()
                .Where(p => !p.IsDeleted && contestIds.Contains(p.ContestId))
                .GroupBy(p => p.ContestId)
                .Select(g => new
                {
                    ContestId = g.Key,
                    Total = g.Count(),
                    Clean = g.Count(p =>
                        p.TabSwitches == 0
                        && p.State != SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled
                        && !_alerts.Get().Any(a => !a.IsDeleted && !a.IsResolved && a.ParticipantId == p.Id)),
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
