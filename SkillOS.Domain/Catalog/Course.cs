using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Catalog;

[Table("tbl_courses")]
public class Course : AuditableGuidBase
{
    public string Name { get; set; } = string.Empty;

    /// <summary>
    /// Academic / life stage: School, Diploma, Undergraduate, Postgraduate, Working Professional, Career Switcher
    /// </summary>
    public string Stage { get; set; } = string.Empty;

    public string? Code { get; set; }

    public string? Description { get; set; }

    public int DisplayOrder { get; set; } = 0;

    public override string? GetEntityName() => $"{Name} ({Stage})";
}
