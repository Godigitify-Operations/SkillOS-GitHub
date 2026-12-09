using ErrorOr;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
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
}

public class CohortTenantScope : ICohortTenantScope
{
    private readonly UserContext _userContext;
    private readonly IUserRepository _users;
    private readonly IStringLocalizer _localizer;

    public CohortTenantScope(
        UserContext userContext,
        IUserRepository users,
        IStringLocalizer localizer)
    {
        _userContext = userContext;
        _users = users;
        _localizer = localizer;
    }

    public Task<ErrorOr<Guid>> ResolveUniversityIdAsync(CancellationToken ct) =>
        InstituteContestTenantHelper.ResolveUniversityIdAsync(_userContext, _users, _localizer, ct);
}
