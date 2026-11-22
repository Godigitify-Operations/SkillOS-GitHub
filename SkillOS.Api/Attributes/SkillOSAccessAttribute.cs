using System;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Attributes;

/// <summary>
/// The menu and permission an endpoint requires, enforced by
/// <see cref="PreProcessors.AuthenticationPreprocessor"/>. There is no role bypass: some role must be
/// granted the menu.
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
