using System;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Attributes;

/// <summary>
/// The menu and permission an endpoint requires, enforced by
/// <see cref="PreProcessors.AuthenticationPreprocessor"/>. There is no role bypass: some role must be
/// granted the menu. Multiple attributes on an endpoint are OR-ed (satisfying any one grants access),
/// and an explicit Denied user override blocks only the menu it names.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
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
