using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Commands.UpdateInstituteContestStatus;

public sealed class UpdateInstituteContestStatusHandler
    : IRequestHandler<UpdateInstituteContestStatusCommand, ErrorOr<InstituteContestDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public UpdateInstituteContestStatusHandler(
        IInstituteContestRepository contests,
        IUserRepository users,
        ILearnerRepository learners,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _users = users;
        _learners = learners;
        _userRoles = userRoles;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<InstituteContestDto>> Handle(
        UpdateInstituteContestStatusCommand request,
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
        var targetStatus = request.Status.Trim().ToLowerInvariant();

        var contestResult = await InstituteContestTenantHelper.ResolveAdminContestAsync(
            _contests.Get()
                .AsTracking()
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
        var effectiveStatus = ContestStatusRules.ResolveEffectiveStatus(contest, DateTime.UtcNow);

        if (!ContestStatusRules.CanTransition(effectiveStatus, targetStatus))
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidStatusTransition,
                _localizer[ErrorCodes.Contest.InvalidStatusTransition, effectiveStatus, targetStatus]);
        }

        if (targetStatus == "live" && contest.Problems.All(p => p.IsDeleted))
        {
            return Error.Validation(
                ErrorCodes.Contest.ProblemsRequiredForLive,
                _localizer[ErrorCodes.Contest.ProblemsRequiredForLive]);
        }

        if (targetStatus is "upcoming" or "live"
            && contest.Problems.Any(p => !p.IsDeleted && p.TestCases.All(tc => tc.IsDeleted)))
        {
            return Error.Validation(
                ErrorCodes.Contest.TestCasesRequiredForLive,
                _localizer[ErrorCodes.Contest.TestCasesRequiredForLive]);
        }

        contest.Status = targetStatus;
        if (targetStatus == "live" && contest.StartAtUtc > DateTime.UtcNow)
        {
            contest.StartAtUtc = DateTime.UtcNow;
        }
        else if (targetStatus == "ended")
        {
            contest.EndAtUtc = DateTime.UtcNow;
        }

        await _contests.SaveChangesAsync(cancellationToken);

        var cohortIds = contest.Cohorts.Where(cc => !cc.IsDeleted).Select(cc => cc.CohortId).Distinct().ToList();
        var cohortCounts = cohortIds.Count == 0 || !contest.UniversityId.HasValue
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.UniversityId == contest.UniversityId.Value && l.CohortId.HasValue && cohortIds.Contains(l.CohortId.Value))
                .GroupBy(l => l.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        return InstituteContestMapper.ToDto(contest, cohortCounts);
    }
}
