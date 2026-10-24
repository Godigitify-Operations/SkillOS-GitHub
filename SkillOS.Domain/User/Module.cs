using System;
using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;
namespace SkillOS.Domain.User;

[Table("tbl_Modules")]
public class Module: DateTimeAuditableIntBase
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public ICollection<Menu> Menus { get; set; } = new List<Menu>();
}
