using System;
using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;
namespace SkillOS.Domain.User;

[Table("tbl_Roles")]
public class Role : AuditableGuidBase
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
    public ICollection<RolePermission> RolePermissions { get; set; } = new List<RolePermission>();

    public override string? GetEntityName() => Name;
}
