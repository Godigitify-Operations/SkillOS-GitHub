using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Catalog;

[Table("tbl_institutions")]
public class Institution : AuditableGuidBase
{
    public string Name { get; set; } = string.Empty;

    public string? ShortName { get; set; }

    public string? Code { get; set; }

    public string? State { get; set; }

    public string? City { get; set; }

    public string Country { get; set; } = "India";

    /// <summary>
    /// Comma-separated or search aliases/acronyms for fuzzy lookup.
    /// </summary>
    public string? Aliases { get; set; }

    public int DisplayOrder { get; set; } = 0;

    public override string? GetEntityName() =>
        !string.IsNullOrWhiteSpace(ShortName) ? $"{ShortName} ({Name})" : Name;
}
