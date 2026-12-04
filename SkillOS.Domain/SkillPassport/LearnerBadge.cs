using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.SkillPassport;

[Table("tbl_learner_badges")]
public class LearnerBadge : AuditableGuidBase
{
    public Guid SkillPassportId { get; private set; }
    public SkillPassport? SkillPassport { get; private set; }

    public Guid BadgeDefinitionId { get; private set; }
    public BadgeDefinition? BadgeDefinition { get; private set; }

    public DateTime EarnedAt { get; private set; } = DateTime.UtcNow;
    public BadgeSourceType SourceType { get; private set; } = BadgeSourceType.System;
    public Guid? SourceId { get; private set; }

    /// <summary>
    /// Non-nullable uniqueness scope key ("once", monthly period like "2026-12", or "course:{id}").
    /// Avoids PostgreSQL NULL != NULL uniqueness issues on repeatable vs one-time badges.
    /// </summary>
    public string AwardKey { get; private set; } = "once";
    public string? PeriodKey { get; private set; }

    public string? CustomTitle { get; private set; }
    public string? CustomIssuer { get; private set; }
    public string? CredentialId { get; private set; }
    public string? CredentialUrl { get; private set; }
    public bool IsVisibleOnPassport { get; private set; } = true;
    public int DisplayOrder { get; private set; }

    private LearnerBadge() { }

    public static LearnerBadge Create(
        Guid skillPassportId,
        Guid badgeDefinitionId,
        DateTime earnedAt,
        BadgeSourceType sourceType = BadgeSourceType.System,
        Guid? sourceId = null,
        string? awardKey = null,
        string? periodKey = null,
        string? customTitle = null,
        string? customIssuer = null,
        string? credentialId = null,
        string? credentialUrl = null,
        bool isVisibleOnPassport = true,
        int displayOrder = 0)
    {
        return new LearnerBadge
        {
            Id = Guid.CreateVersion7(),
            SkillPassportId = skillPassportId,
            BadgeDefinitionId = badgeDefinitionId,
            EarnedAt = earnedAt,
            SourceType = sourceType,
            SourceId = sourceId,
            AwardKey = string.IsNullOrWhiteSpace(awardKey) ? "once" : awardKey.Trim(),
            PeriodKey = string.IsNullOrWhiteSpace(periodKey) ? null : periodKey.Trim(),
            CustomTitle = string.IsNullOrWhiteSpace(customTitle) ? null : customTitle.Trim(),
            CustomIssuer = string.IsNullOrWhiteSpace(customIssuer) ? null : customIssuer.Trim(),
            CredentialId = string.IsNullOrWhiteSpace(credentialId) ? null : credentialId.Trim(),
            CredentialUrl = string.IsNullOrWhiteSpace(credentialUrl) ? null : credentialUrl.Trim(),
            IsVisibleOnPassport = isVisibleOnPassport,
            DisplayOrder = displayOrder,
        };
    }

    public override string? GetEntityName() => CustomTitle ?? BadgeDefinition?.Title ?? AwardKey;
}
