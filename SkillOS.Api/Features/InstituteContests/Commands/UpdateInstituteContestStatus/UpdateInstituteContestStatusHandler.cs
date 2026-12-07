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
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public UpdateInstituteContestStatusHandler(
        IInstituteContestRepository contests,
        IUserRepository users,
        ILearnerRepository learners,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _users = users;
        _learners = learners;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<InstituteContestDto>> Handle(
        UpdateInstituteContestStatusCommand request,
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
        var slug = request.Slug.Trim().ToLowerInvariant();
        var targetStatus = request.Status.Trim().ToLowerInvariant();

        var contest = await _contests.Get()
            .AsTracking()
            .AsSplitQuery()
            .Include(c => c.Problems)
            .Include(c => c.Cohorts)
            .Include(c => c.Participants)
            .Include(c => c.Submissions)
            .Include(c => c.IntegrityAlerts)
            .FirstOrDefaultAsync(c => c.UniversityId == universityId && c.Slug == slug && !c.IsDeleted, cancellationToken);

        if (contest is null)
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, _localizer[ErrorCodes.Contest.NotFound]);
        }

        if (!ContestStatusRules.CanTransition(contest.Status, targetStatus))
        {
            return Error.Validation(
                ErrorCodes.Contest.InvalidStatusTransition,
                _localizer[ErrorCodes.Contest.InvalidStatusTransition, contest.Status, targetStatus]);
        }

        if (targetStatus == "live" && contest.Problems.All(p => p.IsDeleted))
        {
            return Error.Validation(
                ErrorCodes.Contest.ProblemsRequiredForLive,
                _localizer[ErrorCodes.Contest.ProblemsRequiredForLive]);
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
        var cohortCounts = cohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.UniversityId == universityId && l.CohortId.HasValue && cohortIds.Contains(l.CohortId.Value))
                .GroupBy(l => l.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        return InstituteContestMapper.ToDto(contest, cohortCounts);
    }
}
