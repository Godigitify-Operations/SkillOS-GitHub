using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Catalog;

[Table("tbl_skill_catalog")]
public class SkillCatalogItem : AuditableGuidBase
{
    /// <summary>Minimum distinct learners required to auto-promote a Pending custom skill to Approved.</summary>
    public const int AutoPromotionThreshold = 20;

    public string Name { get; set; } = string.Empty;

    public SkillCategory Category { get; set; } = SkillCategory.ProgrammingLanguages;

    public string? IconKey { get; set; }

    /// <summary>Comma-separated search aliases (e.g. "js,ecmascript,es6").</summary>
    public string? Aliases { get; set; }

    /// <summary>Comma-separated role keywords used for recommendations (e.g. "Backend,Full-Stack,API").</summary>
    public string? RelatedRoles { get; set; }

    public int PopularityScore { get; set; } = 50;

    public int DisplayOrder { get; set; } = 0;

    public SkillCatalogStatus Status { get; set; } = SkillCatalogStatus.Approved;

    public SkillCatalogSource Source { get; set; } = SkillCatalogSource.Seed;

    public Guid? SubmittedByUserId { get; set; }

    public int DistinctUserCount { get; set; } = 0;

    /// <summary>When rejected/merged into a canonical skill (e.g. "ReactJS" -> "React"), points to that target.</summary>
    public Guid? CanonicalSkillId { get; set; }

    public DateTime? ApprovedAt { get; set; }

    public Guid? ApprovedByUserId { get; set; }

    public string? RejectionReason { get; set; }

    public SkillCatalogItem? CanonicalSkill { get; set; }

    public override string? GetEntityName() => Name;
}
