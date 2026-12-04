using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.User;

namespace SkillOS.Domain.SkillPassport;

[Table("tbl_skill_passports")]
public class SkillPassport : AuditableGuidBase
{
    public Guid LearnerId { get; private set; }
    public Learner? Learner { get; private set; }

    public Guid UserId { get; private set; }
    public SkillOS.Domain.User.User? User { get; private set; }

    public string PublicHandle { get; private set; } = string.Empty;
    public string TitleBadge { get; private set; } = "Learner";
    public bool IsVerified { get; private set; } = false;
    public bool IsPublic { get; private set; } = true;

    public int ContestsCount { get; private set; }
    public int AwardsCount { get; private set; }
    public int? InstituteRank { get; private set; }
    public int TotalPoints { get; private set; }
    public decimal MonthlyGrowthPercent { get; private set; }

    public ICollection<LearnerBadge> EarnedBadges { get; private set; } =
        new List<LearnerBadge>();

    public ICollection<SkillPassportProficiency> SkillProficiencies { get; private set; } =
        new List<SkillPassportProficiency>();

    public ICollection<SkillPassportSkill> Skills { get; private set; } =
        new List<SkillPassportSkill>();

    public ICollection<SkillPassportPerformancePoint> PerformanceHistory { get; private set; } =
        new List<SkillPassportPerformancePoint>();

    public ICollection<SkillPassportAchievement> Achievements { get; private set; } =
        new List<SkillPassportAchievement>();

    private SkillPassport() { }

    public static SkillPassport Create(
        Guid learnerId,
        Guid userId,
        string publicHandle,
        string titleBadge,
        bool isVerified = false,
        bool isPublic = true,
        int contestsCount = 0,
        int awardsCount = 0,
        int? instituteRank = null,
        int totalPoints = 0,
        decimal monthlyGrowthPercent = 0m)
    {
        var passport = new SkillPassport
        {
            Id = Guid.CreateVersion7(),
            LearnerId = learnerId,
            UserId = userId,
            PublicHandle = publicHandle.Trim().ToLowerInvariant(),
            TitleBadge = string.IsNullOrWhiteSpace(titleBadge) ? "Learner" : titleBadge.Trim(),
            IsVerified = isVerified,
            IsPublic = isPublic,
            ContestsCount = contestsCount,
            AwardsCount = awardsCount,
            InstituteRank = instituteRank,
            TotalPoints = totalPoints,
            MonthlyGrowthPercent = monthlyGrowthPercent,
        };

        return passport;
    }

    public void UpdateSettings(string? publicHandle, string? titleBadge, bool? isPublic)
    {
        var changed = false;

        if (!string.IsNullOrWhiteSpace(publicHandle))
        {
            var normalized = publicHandle.Trim().ToLowerInvariant();
            if (!string.Equals(PublicHandle, normalized, StringComparison.Ordinal))
            {
                PublicHandle = normalized;
                changed = true;
            }
        }

        if (!string.IsNullOrWhiteSpace(titleBadge))
        {
            var trimmedTitle = titleBadge.Trim();
            if (!string.Equals(TitleBadge, trimmedTitle, StringComparison.Ordinal))
            {
                TitleBadge = trimmedTitle;
                changed = true;
            }
        }

        if (isPublic.HasValue && IsPublic != isPublic.Value)
        {
            IsPublic = isPublic.Value;
            changed = true;
        }

        if (changed)
        {
            UpdatedAt = DateTime.UtcNow;
        }
    }

    public override string? GetEntityName() => PublicHandle;
}
