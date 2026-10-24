using System;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.User;

[Table("tbl_UserRoles")]
public class UserRole : AuditableIntBase
{
    [ForeignKey(nameof(User))]
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    [ForeignKey(nameof(Role))]
    public Guid RoleId { get; set; }
    public Role Role { get; set; } = null!;
}
