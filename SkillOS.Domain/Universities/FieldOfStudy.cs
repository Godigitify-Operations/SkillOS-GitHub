using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Universities;

[Table("tbl_fields_of_study")]
public class FieldOfStudy : AuditableIntBase
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }

    public ICollection<Programme> Programmes { get; set; } = new List<Programme>();
    public ICollection<UniversityFieldOfStudy> UniversityFieldsOfStudy { get; set; } = new List<UniversityFieldOfStudy>();

    public override string? GetEntityName() => Name;
}

