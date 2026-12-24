using SkillOS.Domain.Base;
using SkillOS.Domain.Courses;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.Catalog;

[Table("tbl_career_roadmaps")]
public class CareerRoadmap : AuditableGuidBase
{
    public Guid? TechRoleId { get; set; }
    public TechRole? TechRole { get; set; }

    public string RoleTitle { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public bool IsDefault { get; set; }

    public ICollection<CareerRoadmapStage> Stages { get; set; } = new List<CareerRoadmapStage>();

    public override string? GetEntityName() => Title;
}

[Table("tbl_career_roadmap_stages")]
public class CareerRoadmapStage : AuditableGuidBase
{
    public Guid CareerRoadmapId { get; set; }
    public CareerRoadmap CareerRoadmap { get; set; } = null!;

    public int Order { get; set; }

    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    /// <summary>Comma-separated lowercase aliases matched against Skill Passport / analytics skills.</summary>
    public string? SkillKeywords { get; set; }

    public string? SearchQuery { get; set; }

    public string? CtaHref { get; set; }

    public Guid? CourseDetailId { get; set; }
    public CourseDetail? CourseDetail { get; set; }

    public override string? GetEntityName() => Name;
}
