using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Universities;

[Table("tbl_universities")]
public class University : AuditableGuidBase
{
    public string Name { get; set; } = string.Empty;

    /// <summary>Shown in the sidebar and on badges where the full name will not fit.</summary>
    public string? ShortName { get; set; }

    /// <summary>Unique human-facing code, e.g. "KCE-PB07". Used in exports and invite links.</summary>
    public string? Code { get; set; }

    /// <summary>Comma-separated aliases and acronyms that help students find the institute at signup.</summary>
    public string? Aliases { get; set; }

    public string Slug { get; set; } = string.Empty;
    public string ShortDescription { get; set; } = string.Empty;
    public string? WebsiteUrl { get; set; }
    public string? LogoUrl { get; set; }

    public string City { get; set; } = string.Empty;
    public string? Region { get; set; }
    public string Country { get; set; } = "India";
    public string? Address { get; set; }

    public UniversityType UniversityType { get; set; } = UniversityType.University;
    public OwnershipType OwnershipType { get; set; } = OwnershipType.Public;
    public int? FoundedYear { get; set; }
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }

    public UniversityStatus Status { get; set; } = UniversityStatus.Draft;
    public bool IsPublished { get; set; }

    public ICollection<Programme> Programmes { get; set; } = new List<Programme>();
    public ICollection<UniversityFieldOfStudy> UniversityFieldsOfStudy { get; set; } = new List<UniversityFieldOfStudy>();

    public override string? GetEntityName() => Name;
}
