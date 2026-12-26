using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContestBySlug;

public sealed class GetInstituteContestBySlugHandler
    : IRequestHandler<GetInstituteContestBySlugQuery, ErrorOr<InstituteContestDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetInstituteContestBySlugHandler(
        IInstituteContestRepository contests,
        IUserRepository users,
        ILearnerRepository learners,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _users = users;
        _learners = learners;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<InstituteContestDto>> Handle(
        GetInstituteContestBySlugQuery request,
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

        var contestResult = await InstituteContestTenantHelper.ResolveAdminContestAsync(
            _contests.Get()
                .AsNoTracking()
                .AsSplitQuery()
                .Include(c => c.Problems)
                    .ThenInclude(p => p.TestCases)
                .Include(c => c.Cohorts)
                .Include(c => c.Participants)
                .Include(c => c.Submissions)
                .Include(c => c.IntegrityAlerts),
            tenant,
            request.Slug,
            request.ContestId,
            _localizer,
            cancellationToken);

        if (contestResult.IsError)
        {
            return contestResult.Errors;
        }

        var contest = contestResult.Value;
        var batchScope = await _instructorBatchScope.ResolveAsync(contest.UniversityId ?? tenant.UniversityId, cancellationToken);
        if (!InstituteContestTenantHelper.IsContestVisibleToBatchScope(contest, batchScope))
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, _localizer[ErrorCodes.Contest.NotFound]);
        }

        if (batchScope.IsBatchScoped)
        {
            var allowedUserIds = batchScope.AssignedLearnerUserIds.ToHashSet();

            contest.Participants = contest.Participants
                .Where(p => allowedUserIds.Contains(p.UserId))
                .ToList();
            contest.Submissions = contest.Submissions
                .Where(s => allowedUserIds.Contains(s.UserId))
                .ToList();
            var allowedParticipantIds = contest.Participants.Select(p => p.Id).ToHashSet();
            contest.IntegrityAlerts = contest.IntegrityAlerts
                .Where(a => allowedParticipantIds.Contains(a.ParticipantId))
                .ToList();
        }

        var cohortIds = contest.Cohorts
            .Where(cc => !cc.IsDeleted && (!batchScope.IsBatchScoped || batchScope.AssignedCohortIds.Contains(cc.CohortId)))
            .Select(cc => cc.CohortId)
            .Distinct()
            .ToList();

        var cohortCounts = cohortIds.Count == 0 || !contest.UniversityId.HasValue
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.UniversityId == contest.UniversityId.Value && l.CohortId.HasValue && cohortIds.Contains(l.CohortId.Value))
                .GroupBy(l => l.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        var totalInstituteLearners = batchScope.IsBatchScoped
            ? (contest.Cohorts.Any(cc => !cc.IsDeleted) || string.Equals(contest.Scope, "public", StringComparison.OrdinalIgnoreCase) || !contest.UniversityId.HasValue
                ? (int?)null
                : await InstituteContestTenantHelper.GetBatchLearnerUserIdsQuery(_learners, batchScope).Distinct().CountAsync(cancellationToken))
            : await InstituteContestTenantHelper.CountEligibleLearnersAsync(
                _learners,
                _userRoles,
                contest,
                cohortIds.Count,
                cancellationToken);

        return InstituteContestMapper.ToDto(contest, cohortCounts, instituteTotalLearners: totalInstituteLearners);
    }
}
