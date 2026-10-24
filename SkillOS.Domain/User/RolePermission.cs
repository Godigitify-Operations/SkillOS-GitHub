using System;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.User;

[Table("tbl_RolePermissions")]
public class RolePermission : AuditableIntBase
{
    [ForeignKey(nameof(Role))]
    public Guid RoleId { get; set; }
    public Role Role { get; set; } = null!;

    [ForeignKey(nameof(Menu))]
    public int MenuId { get; set; }
    public Menu Menu { get; set; } = null!;
    public ICollection<PermissionType> Permissions { get; set; } = new List<PermissionType>();
}
