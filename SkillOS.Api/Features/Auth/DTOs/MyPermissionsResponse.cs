using System;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Auth.DTOs;

/// <summary>
/// The caller's effective permissions after role grants and overrides — the same decision
/// <see cref="PreProcessors.AuthenticationPreprocessor"/> makes per request.
/// </summary>
public class MyPermissionsResponse
{
    public Guid UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public bool IsBatchScopedInstructor { get; set; }
    public bool IsSkillOsMentor { get; set; }

    /// <summary>Only modules and menus the caller can access, so this is also the navigation.</summary>
    public List<ModulePermissionResponse> Modules { get; set; } = new();
}

public class ModulePermissionResponse
{
    public int ModuleId { get; set; }
    public string Name { get; set; } = string.Empty;
    public List<MenuPermissionResponse> Menus { get; set; } = new();
}

public class MenuPermissionResponse
{
    public int MenuId { get; set; }
    public string Name { get; set; } = string.Empty;

    /// <summary>Null for a parent row that only expands.</summary>
    public string? Route { get; set; }

    /// <summary>Lucide icon name.</summary>
    public string? Icon { get; set; }

    public int DisplayOrder { get; set; }

    /// <summary>Portal=1, Console=2, Pinned=3.</summary>
    public NavSection NavSection { get; set; }

    public int? ParentMenuId { get; set; }

    /// <summary>Ascending. View=1, Add=2, Edit=3, Delete=4.</summary>
    public List<PermissionType> Permissions { get; set; } = new();
}
