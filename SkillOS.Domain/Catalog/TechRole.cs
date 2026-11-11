using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Catalog;

[Table("tbl_tech_roles")]
public class TechRole : AuditableGuidBase
{
    public string Title { get; set; } = string.Empty;

    public string Category { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int DisplayOrder { get; set; } = 0;

    public override string? GetEntityName() => Title;
}
