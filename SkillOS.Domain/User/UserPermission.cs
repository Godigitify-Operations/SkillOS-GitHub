using System;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.User;

[Table("tbl_UserPermissions")]
public class UserPermission : AuditableIntBase
{
    [ForeignKey(nameof(User))]
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    
    [ForeignKey(nameof(Menu))]
    public int MenuId { get; set; }
    public Menu Menu { get; set; } = null!;
    public ICollection<OverWritePermission> OverWritePermissions { get; set; } = new List<OverWritePermission>();
}


public class OverWritePermission
{
    public PermissionType Permission { get; set; } 
    public PermissionStatus IsGranted { get; set; } = PermissionStatus.Denied;
}
