using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Shared;

namespace SkillOS.Api.Features.Auth.Queries.GetMyPermissions;

/// <summary>
/// Must match <see cref="PreProcessors.AuthenticationPreprocessor.CheckPermissionsAsync"/>, or the UI
/// offers actions the API rejects. Per menu and permission: user Denied → no; user Granted → yes;
/// otherwise yes if any of the user's roles grants it.
/// </summary>
public class GetMyPermissionsHandler : IRequestHandler<GetMyPermissionsQuery, ErrorOr<MyPermissionsResponse>>
{
    private readonly IUserRoleRepository _userRoleRepository;
    private readonly IRolePermissionRepository _rolePermissionRepository;
    private readonly IUserPermissionRepository _userPermissionRepository;
    private readonly IMenuRepository _menuRepository;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<GetMyPermissionsHandler> _logger;

    public GetMyPermissionsHandler(
        IUserRoleRepository userRoleRepository,
        IRolePermissionRepository rolePermissionRepository,
        IUserPermissionRepository userPermissionRepository,
        IMenuRepository menuRepository,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer,
        ILogger<GetMyPermissionsHandler> logger)
    {
        _userRoleRepository = userRoleRepository;
        _rolePermissionRepository = rolePermissionRepository;
        _userPermissionRepository = userPermissionRepository;
        _menuRepository = menuRepository;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<MyPermissionsResponse>> Handle(GetMyPermissionsQuery request, CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);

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

        // Several UserPermission rows per menu are possible; Denied wins across all of them.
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

        var isSkillOsMentor = roleIds.Contains(SystemRoles.SkillOSMentor)
            && !roleIds.Contains(SystemRoles.Administrator)
            && !roleIds.Contains(SystemRoles.InstituteAdmin)
            && !roleIds.Contains(SystemRoles.Instructor);

        var batchScope = await _instructorBatchScope.ResolveAsync(null, cancellationToken);
        if (batchScope.IsBatchScoped &&
            effective.TryGetValue((int)MenuTypes.InstituteProgrammes, out var programmePerms))
        {
            programmePerms.RemoveWhere(p => p != PermissionType.View);
            if (programmePerms.Count == 0)
            {
                effective.Remove((int)MenuTypes.InstituteProgrammes);
            }
        }

        if (isSkillOsMentor)
        {
            effective.Remove((int)MenuTypes.InstituteDashboard);
            effective.Remove((int)MenuTypes.InstituteProgrammes);
            effective.Remove((int)MenuTypes.InstituteStudents);
            effective.Remove((int)MenuTypes.InstituteContests);
            effective.Remove((int)MenuTypes.InstituteReports);
            effective.Remove((int)MenuTypes.InstituteSettings);
        }

        var menuIds = effective.Keys.ToList();
        var rows = menuIds.Count == 0
            ? new List<MenuRow>()
            : await _menuRepository.Get()
                .Where(m => menuIds.Contains(m.Id))
                .Select(m => new MenuRow(
                    m.Id, m.Name, m.Route, m.Icon, m.DisplayOrder, m.NavSection, m.ParentMenuId,
                    m.ModuleId, m.Module.Name))
                .ToListAsync(cancellationToken);

        // Permission rows can outlive a deleted menu; the join drops those.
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
            IsBatchScopedInstructor = batchScope.IsBatchScoped,
            IsSkillOsMentor = isSkillOsMentor,
            Modules = modules
        };
    }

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
