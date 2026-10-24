using System;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.User;

[Table("tbl_Menus")]
public class Menu: DateTimeAuditableIntBase
{
    [ForeignKey(nameof(Module))]
    public int ModuleId { get; set; }
    public Module Module { get; set; } = null!;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; } = string.Empty;

    /// <summary>
    /// The client path this menu opens, e.g. "/admin/users". Null for a parent row that only
    /// expands its children. Whether the client actually HAS a page at this path is the client's
    /// own knowledge — see implemented-routes.ts — so a route here is a destination, not a promise.
    /// </summary>
    public string? Route { get; set; }

    /// <summary>A lucide icon name, e.g. "GraduationCap". An unknown name draws the client's fallback icon.</summary>
    public string? Icon { get; set; }

    /// <summary>Sort key within <see cref="NavSection"/>. A console module's position is its lowest-ordered visible row.</summary>
    public int DisplayOrder { get; set; }

    public NavSection NavSection { get; set; } = NavSection.Console;

    /// <summary>One level of nesting only — Settings and its three children are the whole use of it.</summary>
    [ForeignKey(nameof(ParentMenu))]
    public int? ParentMenuId { get; set; }
    public Menu? ParentMenu { get; set; }
    public ICollection<Menu> Children { get; set; } = new List<Menu>();
    public ICollection<PermissionType> PermissionsSupported { get; set; } = new List<PermissionType>();
    public ICollection<UserPermission> UserPermissions { get; set; } = new List<UserPermission>();
    public ICollection<RolePermission> RolePermissions { get; set; } = new List<RolePermission>();
}
