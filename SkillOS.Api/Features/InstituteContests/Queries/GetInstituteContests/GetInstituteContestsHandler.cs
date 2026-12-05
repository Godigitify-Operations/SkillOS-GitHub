using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContests;

public sealed class GetInstituteContestsHandler
    : IRequestHandler<GetInstituteContestsQuery, ErrorOr<IReadOnlyList<InstituteContestDto>>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IUserRepository _users;
    private readonly ILearnerRepository _learners;
    private readonly UserContext _userContext;

    public GetInstituteContestsHandler(
        IInstituteContestRepository contests,
        IUserRepository users,
        ILearnerRepository learners,
        UserContext userContext)
    {
        _contests = contests;
        _users = users;
        _learners = learners;
        _userContext = userContext;
    }

    public async Task<ErrorOr<IReadOnlyList<InstituteContestDto>>> Handle(
        GetInstituteContestsQuery request,
        CancellationToken cancellationToken)
    {
        var universityResult = await InstituteContestTenantHelper.ResolveUniversityIdAsync(
            _userContext,
            _users,
            cancellationToken);
        if (universityResult.IsError)
        {
            return universityResult.Errors;
        }

        var universityId = universityResult.Value;

        var query = _contests.Get()
            .AsNoTracking()
            .Include(c => c.Problems)
            .Include(c => c.Cohorts)
            .Where(c => c.UniversityId == universityId && !c.IsDeleted);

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

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = $"%{request.Search.Trim()}%";
            query = query.Where(c =>
                EF.Functions.ILike(c.Title, term) ||
                EF.Functions.ILike(c.Code, term) ||
                (c.SeriesName != null && EF.Functions.ILike(c.SeriesName, term)));
        }

        var contests = await query
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync(cancellationToken);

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

        return contests
            .Select(c => InstituteContestMapper.ToDto(c, cohortCounts))
            .ToList();
    }
}
