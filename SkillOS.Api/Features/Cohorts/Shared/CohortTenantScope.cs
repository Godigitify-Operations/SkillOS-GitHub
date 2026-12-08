using ErrorOr;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Cohorts.Shared;

public interface ICohortTenantScope
{
    /// <summary>
    /// Returns <c>null</c> when the caller holds <see cref="MenuTypes.ManageLearners"/> for the
    /// requested permission (global SuperAdmin access); otherwise resolves the caller's
    /// UniversityId strictly from UserContext / User record and fails closed if unassociated.
    /// </summary>
    Task<ErrorOr<Guid?>> ResolveScopedUniversityIdAsync(
        PermissionType manageLearnersPermission,
        CancellationToken ct);
}

public class CohortTenantScope : ICohortTenantScope
{
    private readonly UserContext _userContext;
    private readonly IUserRepository _users;
    private readonly IUserPermissionRepository _userPermissions;
    private readonly IRolePermissionRepository _rolePermissions;
    private readonly IUserRoleRepository _userRoles;
    private readonly IMemoryCache _cache;
    private readonly IStringLocalizer _localizer;

    public CohortTenantScope(
        UserContext userContext,
        IUserRepository users,
        IUserPermissionRepository userPermissions,
        IRolePermissionRepository rolePermissions,
        IUserRoleRepository userRoles,
        IMemoryCache cache,
        IStringLocalizer localizer)
    {
        _userContext = userContext;
        _users = users;
        _userPermissions = userPermissions;
        _rolePermissions = rolePermissions;
        _userRoles = userRoles;
        _cache = cache;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Guid?>> ResolveScopedUniversityIdAsync(
        PermissionType manageLearnersPermission,
        CancellationToken ct)
    {
        if (_userContext.UserId != Guid.Empty &&
            await HasManageLearnersPermissionAsync(_userContext.UserId, manageLearnersPermission, ct))
        {
            return (Guid?)null;
        }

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

    private async Task<bool> HasManageLearnersPermissionAsync(
        Guid userId,
        PermissionType permission,
        CancellationToken ct)
    {
        var menuId = (int)MenuTypes.ManageLearners;
        var cacheKey = $"auth:perm:{userId}:{menuId}:{(int)permission}";
        if (_cache.TryGetValue(cacheKey, out bool isPermitted))
        {
            return isPermitted;
        }

        var overridesPerRow = await _userPermissions.Get()
            .AsNoTracking()
            .Where(up => up.UserId == userId && up.MenuId == menuId && !up.IsDeleted)
            .Select(up => up.OverWritePermissions)
            .ToListAsync(ct);

        var matching = overridesPerRow
            .SelectMany(o => o)
            .Where(op => op.Permission == permission)
            .Select(op => op.IsGranted)
            .ToList();

        if (matching.Contains(PermissionStatus.Denied))
        {
            _cache.Set(cacheKey, false, TimeSpan.FromMinutes(2));
            return false;
        }

        if (matching.Contains(PermissionStatus.Granted))
        {
            _cache.Set(cacheKey, true, TimeSpan.FromMinutes(2));
            return true;
        }

        var hasRolePermission = await _rolePermissions.Get()
            .AsNoTracking()
            .Where(rp => !rp.IsDeleted
                && rp.MenuId == menuId
                && rp.Permissions.Contains(permission)
                && _userRoles.Get().Any(ur =>
                    ur.UserId == userId
                    && ur.RoleId == rp.RoleId
                    && !ur.IsDeleted))
            .AnyAsync(ct);

        _cache.Set(cacheKey, hasRolePermission, TimeSpan.FromMinutes(2));
        return hasRolePermission;
    }
}
