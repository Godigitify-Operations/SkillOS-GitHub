using ErrorOr;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Shared;

public sealed record ContestTenantContext(Guid? UniversityId, bool IsSuperAdmin);

public static class InstituteContestTenantHelper
{
    public static async Task<ErrorOr<Guid>> ResolveUniversityIdAsync(
        UserContext userContext,
        IUserRepository users,
        IStringLocalizer localizer,
        CancellationToken ct)
    {
        if (userContext.UserId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, localizer[ErrorCodes.User.Unauthorized]);
        }

        var universityId = userContext.UniversityId
            ?? await users.Get()
                .AsNoTracking()
                .Where(u => u.Id == userContext.UserId && !u.IsDeleted && u.IsActive)
                .Select(u => u.UniversityId)
                .FirstOrDefaultAsync(ct);

        if (!universityId.HasValue || universityId.Value == Guid.Empty)
        {
            return Error.Forbidden(
                ErrorCodes.Contest.AccountNotAssociatedWithInstitute,
                localizer[ErrorCodes.Contest.AccountNotAssociatedWithInstitute]);
        }

        return universityId.Value;
    }

    /// <summary>
    /// Resolves the caller's tenant context. SuperAdmins (Administrator role) are allowed without
    /// a UniversityId (enabling global contests and cross-institute management); all other callers
    /// fail closed with Forbidden when they have no university association.
    /// </summary>
    public static async Task<ErrorOr<ContestTenantContext>> ResolveTenantContextAsync(
        UserContext userContext,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        CancellationToken ct)
    {
        if (userContext.UserId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, localizer[ErrorCodes.User.Unauthorized]);
        }

        var isSuperAdmin = await userRoles.ExistsAsync(
            ur => ur.UserId == userContext.UserId
               && ur.RoleId == SystemRoles.Administrator
               && !ur.IsDeleted
               && ur.IsActive,
            ct);

        var universityId = userContext.UniversityId
            ?? await users.Get()
                .AsNoTracking()
                .Where(u => u.Id == userContext.UserId && !u.IsDeleted && u.IsActive)
                .Select(u => u.UniversityId)
                .FirstOrDefaultAsync(ct);

        var resolvedUniversityId = universityId.HasValue && universityId.Value != Guid.Empty
            ? universityId.Value
            : (Guid?)null;

        if (!isSuperAdmin && !resolvedUniversityId.HasValue)
        {
            return Error.Forbidden(
                ErrorCodes.Contest.AccountNotAssociatedWithInstitute,
                localizer[ErrorCodes.Contest.AccountNotAssociatedWithInstitute]);
        }

        return new ContestTenantContext(resolvedUniversityId, isSuperAdmin);
    }

    /// <summary>
    /// Resolves a single contest for an institute admin or SuperAdmin caller.
    /// Prefers <paramref name="contestId"/> when supplied; otherwise resolves by <paramref name="slug"/>
    /// and returns Conflict (<see cref="ErrorCodes.Contest.AmbiguousSlug"/>) if multiple institutions
    /// share the same slug.
    /// </summary>
    public static async Task<ErrorOr<InstituteContest>> ResolveAdminContestAsync(
        IQueryable<InstituteContest> contests,
        ContestTenantContext tenant,
        string slug,
        Guid? contestId,
        IStringLocalizer localizer,
        CancellationToken ct)
    {
        var scoped = contests.Where(c => !c.IsDeleted && (tenant.IsSuperAdmin || c.UniversityId == tenant.UniversityId));

        if (contestId.HasValue && contestId.Value != Guid.Empty)
        {
            var byId = await scoped.FirstOrDefaultAsync(c => c.Id == contestId.Value, ct);
            return byId is not null
                ? byId
                : Error.NotFound(ErrorCodes.Contest.NotFound, localizer[ErrorCodes.Contest.NotFound]);
        }

        var normalizedSlug = slug.Trim().ToLowerInvariant();
        var matches = await scoped
            .Where(c => c.Slug == normalizedSlug)
            .Take(2)
            .ToListAsync(ct);

        if (matches.Count == 0)
        {
            return Error.NotFound(ErrorCodes.Contest.NotFound, localizer[ErrorCodes.Contest.NotFound]);
        }

        if (matches.Count > 1)
        {
            return Error.Conflict(ErrorCodes.Contest.AmbiguousSlug, localizer[ErrorCodes.Contest.AmbiguousSlug]);
        }

        return matches[0];
    }

    public static async Task<int?> CountEligibleLearnersAsync(
        ILearnerRepository learners,
        IUserRoleRepository userRoles,
        SkillOS.Domain.InstituteContests.InstituteContest contest,
        int cohortCount,
        CancellationToken ct)
    {
        var isPublic = string.Equals(contest.Scope, "public", StringComparison.OrdinalIgnoreCase);
        var isGlobal = !contest.UniversityId.HasValue;
        if (cohortCount > 0 || isPublic || isGlobal)
        {
            return null;
        }

        return await learners.Get()
            .AsNoTracking()
            .CountAsync(
                l => !l.IsDeleted
                  && l.IsActive
                  && l.User != null
                  && !l.User.IsDeleted
                  && l.User.IsActive
                  && l.UniversityId == contest.UniversityId!.Value,
                ct);
    }

    public static bool IsContestVisibleToBatchScope(
        InstituteContest contest,
        InstructorBatchScopeResult batchScope)
    {
        if (!batchScope.IsBatchScoped)
        {
            return true;
        }

        var activeCohortIds = contest.Cohorts
            .Where(cc => !cc.IsDeleted)
            .Select(cc => cc.CohortId)
            .ToList();

        return activeCohortIds.Count == 0 ||
               activeCohortIds.Any(id => batchScope.AssignedCohortIds.Contains(id));
    }

    public static IQueryable<Guid> GetBatchLearnerUserIdsQuery(
        ILearnerRepository learners,
        InstructorBatchScopeResult batchScope) =>
        learners.Get()
            .AsNoTracking()
            .Where(l => !l.IsDeleted && batchScope.AssignedLearnerIds.Contains(l.Id))
            .Select(l => l.UserId);
}
