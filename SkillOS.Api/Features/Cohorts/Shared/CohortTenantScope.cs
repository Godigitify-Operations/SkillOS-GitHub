using ErrorOr;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Cohorts.Shared;

public interface ICohortTenantScope
{
    /// <summary>
    /// Resolves the caller's UniversityId strictly from UserContext / User record and fails
    /// closed if unassociated. Cohorts have no global (cross-institute) scope: every caller is
    /// pinned to exactly one university, so the result is never null.
    /// </summary>
    Task<ErrorOr<Guid>> ResolveUniversityIdAsync(CancellationToken ct);

    /// <summary>
    /// Resolves tenant context allowing SuperAdmin (UniversityId == null) alongside institute-scoped callers.
    /// </summary>
    Task<ErrorOr<InstituteTenantContext>> ResolveTenantContextAsync(CancellationToken ct);

    /// <summary>
    /// Resolves batch-level scope when the caller is an Instructor (not InstituteAdmin or SuperAdmin).
    /// </summary>
    Task<InstructorBatchScopeResult> ResolveInstructorBatchScopeAsync(Guid? universityId, CancellationToken ct);
}

public class CohortTenantScope : ICohortTenantScope
{
    private readonly UserContext _userContext;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly IStringLocalizer _localizer;

    public CohortTenantScope(
        UserContext userContext,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        IStringLocalizer localizer)
    {
        _userContext = userContext;
        _users = users;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _localizer = localizer;
    }

    public Task<ErrorOr<Guid>> ResolveUniversityIdAsync(CancellationToken ct) =>
        InstituteContestTenantHelper.ResolveUniversityIdAsync(_userContext, _users, _localizer, ct);

    public Task<ErrorOr<InstituteTenantContext>> ResolveTenantContextAsync(CancellationToken ct) =>
        InstituteTenantHelper.ResolveTenantContextAsync(_userContext, _users, _userRoles, _localizer, ct);

    public Task<InstructorBatchScopeResult> ResolveInstructorBatchScopeAsync(Guid? universityId, CancellationToken ct) =>
        _instructorBatchScope.ResolveAsync(universityId, ct);
}
