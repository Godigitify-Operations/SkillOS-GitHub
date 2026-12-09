using ErrorOr;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Cohorts.Shared;

public interface ICohortTenantScope
{
    /// <summary>
    /// Resolves the caller's UniversityId strictly from UserContext / User record
    /// and fails closed if unassociated.
    /// </summary>
    Task<ErrorOr<Guid?>> ResolveScopedUniversityIdAsync(
        PermissionType _,
        CancellationToken ct);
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

    public async Task<ErrorOr<Guid?>> ResolveScopedUniversityIdAsync(
        PermissionType _,
        CancellationToken ct)
    {
        var universityResult = await InstituteContestTenantHelper.ResolveUniversityIdAsync(
            _userContext,
            _users,
            _localizer,
            ct);

        if (universityResult.IsError)
        {
            return universityResult.Errors;
        }

        return (Guid?)universityResult.Value;
    }
}
