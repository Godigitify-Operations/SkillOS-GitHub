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

    /// <summary>Client path, e.g. "/admin/users". Null for a parent row that only expands its children.</summary>
    public string? Route { get; set; }

    /// <summary>Lucide icon name, e.g. "GraduationCap".</summary>
    public string? Icon { get; set; }

    /// <summary>Sort key within <see cref="NavSection"/>.</summary>
    public int DisplayOrder { get; set; }

    public NavSection NavSection { get; set; } = NavSection.Console;

    /// <summary>One level of nesting only.</summary>
    [ForeignKey(nameof(ParentMenu))]
    public int? ParentMenuId { get; set; }
    public Menu? ParentMenu { get; set; }
    public ICollection<Menu> Children { get; set; } = new List<Menu>();
    public ICollection<PermissionType> PermissionsSupported { get; set; } = new List<PermissionType>();
    public ICollection<UserPermission> UserPermissions { get; set; } = new List<UserPermission>();
    public ICollection<RolePermission> RolePermissions { get; set; } = new List<RolePermission>();
}
