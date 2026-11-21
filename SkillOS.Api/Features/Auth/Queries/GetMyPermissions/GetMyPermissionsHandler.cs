using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Queries.GetMyPermissions;

/// <summary>
/// Resolves the caller's effective permissions across every menu.
///
/// This MUST stay behaviourally identical to
/// <see cref="PreProcessors.AuthenticationPreprocessor.CheckPermissionsAsync"/>, which decides the
/// same thing for a single (menu, permission) pair on every request. If the two ever disagree the
/// UI will offer actions the API then rejects with a 403 (or hide actions that would have worked).
/// The rule, per (menu, permission):
///   explicit user Denied  -> no
///   explicit user Granted -> yes
///   otherwise             -> yes iff some role of the user grants it
/// </summary>
public class GetMyPermissionsHandler : IRequestHandler<GetMyPermissionsQuery, ErrorOr<MyPermissionsResponse>>
{
    private readonly IUserRoleRepository _userRoleRepository;
    private readonly IRolePermissionRepository _rolePermissionRepository;
    private readonly IUserPermissionRepository _userPermissionRepository;
    private readonly IMenuRepository _menuRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<GetMyPermissionsHandler> _logger;

    public GetMyPermissionsHandler(
        IUserRoleRepository userRoleRepository,
        IRolePermissionRepository rolePermissionRepository,
        IUserPermissionRepository userPermissionRepository,
        IMenuRepository menuRepository,
        UserContext userContext,
        IStringLocalizer localizer,
        ILogger<GetMyPermissionsHandler> logger)
    {
        _userRoleRepository = userRoleRepository;
        _rolePermissionRepository = rolePermissionRepository;
        _userPermissionRepository = userPermissionRepository;
        _menuRepository = menuRepository;
        _userContext = userContext;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<MyPermissionsResponse>> Handle(GetMyPermissionsQuery request, CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);

        // The soft-delete global query filter covers IsDeleted on every one of these.
        var roleIds = await _userRoleRepository.Get()
            .Where(ur => ur.UserId == userId)
            .Select(ur => ur.RoleId)
            .ToListAsync(cancellationToken);

        var roleGrants = roleIds.Count == 0
            ? new List<(int MenuId, List<PermissionType> Permissions)>()
            : (await _rolePermissionRepository.Get()
                .Where(rp => roleIds.Contains(rp.RoleId))
                .Select(rp => new { rp.MenuId, rp.Permissions })
                .ToListAsync(cancellationToken))
              .Select(x => (x.MenuId, x.Permissions.ToList()))
              .ToList();

        var overrides = (await _userPermissionRepository.Get()
            .Where(up => up.UserId == userId)
            .Select(up => new { up.MenuId, up.OverWritePermissions })
            .ToListAsync(cancellationToken))
            .Select(x => (x.MenuId, Overrides: x.OverWritePermissions.ToList()))
            .ToList();

        // A user may hold several UserPermission rows for the same menu (e.g. one per role), so
        // flatten first and let Denied win across all of them — matching the preprocessor.
        var denied = overrides
            .SelectMany(o => o.Overrides
                .Where(p => p.IsGranted == PermissionStatus.Denied)
                .Select(p => (o.MenuId, p.Permission)))
            .ToHashSet();

        var effective = new Dictionary<int, HashSet<PermissionType>>();

        void Grant(int menuId, PermissionType permission)
        {
            if (denied.Contains((menuId, permission)))
                return;
            if (!effective.TryGetValue(menuId, out var set))
                effective[menuId] = set = new HashSet<PermissionType>();
            set.Add(permission);
        }

        foreach (var (menuId, permissions) in roleGrants)
            foreach (var permission in permissions)
                Grant(menuId, permission);

        foreach (var (menuId, perms) in overrides)
            foreach (var granted in perms.Where(p => p.IsGranted == PermissionStatus.Granted))
                Grant(menuId, granted.Permission);

        var menuIds = effective.Keys.ToList();
        var rows = menuIds.Count == 0
            ? new List<MenuRow>()
            : await _menuRepository.Get()
                .Where(m => menuIds.Contains(m.Id))
                .Select(m => new MenuRow(
                    m.Id, m.Name, m.Route, m.Icon, m.DisplayOrder, m.NavSection, m.ParentMenuId,
                    m.ModuleId, m.Module.Name))
                .ToListAsync(cancellationToken);

        // A menu row that is soft-deleted (or missing) still leaves its permission rows behind, so
        // effective may name menus the join drops. Surfacing that is better than silently shrinking
        // the user's navigation.
        if (rows.Count != effective.Count)
        {
            _logger.LogWarning(
                "PERMISSIONS: User {UserId} holds permissions on {GrantedCount} menus but only {ResolvedCount} resolved. Missing menu ids: {MissingIds}",
                userId, effective.Count, rows.Count,
                string.Join(", ", effective.Keys.Except(rows.Select(r => r.MenuId))));
        }

        var modules = rows
            .GroupBy(r => new { r.ModuleId, r.ModuleName })
            .OrderBy(g => g.Key.ModuleId)
            .Select(g => new ModulePermissionResponse
            {
                ModuleId = g.Key.ModuleId,
                Name = g.Key.ModuleName,
                Menus = g
                    .OrderBy(r => r.DisplayOrder)
                    .ThenBy(r => r.MenuId)
                    .Select(r => new MenuPermissionResponse
                    {
                        MenuId = r.MenuId,
                        Name = r.Name,
                        Route = r.Route,
                        Icon = r.Icon,
                        DisplayOrder = r.DisplayOrder,
                        NavSection = r.NavSection,
                        ParentMenuId = r.ParentMenuId,
                        Permissions = effective[r.MenuId].OrderBy(p => (int)p).ToList()
                    })
                    .ToList()
            })
            .ToList();

        return new MyPermissionsResponse
        {
            UserId = userId,
            UserName = _userContext.UserName,
            Modules = modules
        };
    }

    /// <summary>Flat projection of the menu rows the caller holds, before they are grouped by module.</summary>
    private sealed record MenuRow(
        int MenuId,
        string Name,
        string? Route,
        string? Icon,
        int DisplayOrder,
        NavSection NavSection,
        int? ParentMenuId,
        int ModuleId,
        string ModuleName);
}
