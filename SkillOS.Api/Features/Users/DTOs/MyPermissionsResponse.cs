using System;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Users.DTOs;

/// <summary>
/// The caller's effective permission set — what the signed-in user may actually do, after role
/// grants and user-level overrides have been resolved. Intended for clients building navigation
/// and route guards; it mirrors the decision
/// <see cref="PreProcessors.AuthenticationPreprocessor"/> makes per request.
/// </summary>
public class MyPermissionsResponse
{
    public Guid UserId { get; set; }
    public string UserName { get; set; } = string.Empty;

    /// <summary>
    /// Only modules containing at least one menu the caller holds a permission on. Menus with no
    /// access are omitted entirely, and a module left with none is omitted with them — so this is
    /// both the permission set AND the navigation, and the two cannot disagree.
    /// </summary>
    public List<ModulePermissionResponse> Modules { get; set; } = new();
}

public class ModulePermissionResponse
{
    /// <summary>Stable primary key, matching the ModuleType enum (e.g. 1 = Administration).</summary>
    public int ModuleId { get; set; }
    public string Name { get; set; } = string.Empty;
    public List<MenuPermissionResponse> Menus { get; set; } = new();
}

public class MenuPermissionResponse
{
    /// <summary>Stable primary key, matching the MenuTypes enum (e.g. 101 = ManageUsers).</summary>
    public int MenuId { get; set; }
    public string Name { get; set; } = string.Empty;

    /// <summary>The client path this menu opens. Null for a parent row that only expands.</summary>
    public string? Route { get; set; }

    /// <summary>A lucide icon name. The client falls back to a default for anything it does not know.</summary>
    public string? Icon { get; set; }

    /// <summary>Sort key within the section.</summary>
    public int DisplayOrder { get; set; }

    /// <summary>Serialized as an integer: Portal=1, Console=2, Pinned=3.</summary>
    public NavSection NavSection { get; set; }

    public int? ParentMenuId { get; set; }

    /// <summary>Effective permissions, ascending. Serialized as integers: View=1, Add=2, Edit=3, Delete=4.</summary>
    public List<PermissionType> Permissions { get; set; } = new();
}
