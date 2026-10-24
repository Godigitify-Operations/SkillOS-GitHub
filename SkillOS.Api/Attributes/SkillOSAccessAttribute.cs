using System;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Attributes;

/// <summary>
/// Declares the menu + permission an endpoint requires. Enforced by
/// <see cref="PreProcessors.AuthenticationPreprocessor"/>.
///
/// Endpoints without this attribute are public unless they declare another authentication requirement.
/// There is no role-based bypass: access is granted purely by the caller's user/role permissions,
/// so every protected endpoint must be reachable via a seeded or assigned RolePermission.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = false)]
public class SkillOSAccessAttribute : Attribute
{
    public MenuTypes Menu { get; set; }
    public PermissionType Permission { get; set; } = PermissionType.View;

    public SkillOSAccessAttribute() { }

    public SkillOSAccessAttribute(MenuTypes menu, PermissionType permission)
    {
        Menu = menu;
        Permission = permission;
    }
}
