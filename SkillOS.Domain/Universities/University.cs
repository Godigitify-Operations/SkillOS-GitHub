using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Universities;

[Table("tbl_universities")]
public class University : AuditableGuidBase
{
    // Identity & Copy
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string ShortDescription { get; set; } = string.Empty;
    public string? WebsiteUrl { get; set; }
    public string? LogoUrl { get; set; }

    // Location
    public string City { get; set; } = string.Empty;
    public string? Region { get; set; }
    public string Country { get; set; } = "India";
    public string? Address { get; set; }

    // Classification & Contact
    public UniversityType UniversityType { get; set; } = UniversityType.University;
    public OwnershipType OwnershipType { get; set; } = OwnershipType.Public;
    public int? FoundedYear { get; set; }
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }

    // Lifecycle
    public UniversityStatus Status { get; set; } = UniversityStatus.Draft;
    public bool IsPublished { get; set; }

    public ICollection<Programme> Programmes { get; set; } = new List<Programme>();
    public ICollection<UniversityFieldOfStudy> UniversityFieldsOfStudy { get; set; } = new List<UniversityFieldOfStudy>();

    public override string? GetEntityName() => Name;
}
