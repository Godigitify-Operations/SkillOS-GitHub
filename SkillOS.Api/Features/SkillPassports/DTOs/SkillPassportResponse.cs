namespace SkillOS.Api.Features.SkillPassports.DTOs;

public sealed class SkillPassportResponse
{
    public Guid Id { get; set; }
    public string PublicHandle { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string EducationSummary { get; set; } = string.Empty;
    public string TitleBadge { get; set; } = string.Empty;
    public bool IsVerified { get; set; }
    public bool IsPublic { get; set; }
    public string ShareUrl { get; set; } = string.Empty;
    public SkillPassportStatsDto Stats { get; set; } = new();
    public List<SkillPassportCertificationDto> Certifications { get; set; } = new();
    public List<SkillPassportProficiencyDto> SkillGraph { get; set; } = new();
    public List<SkillPassportSkillCategoryDto> SkillCategories { get; set; } = new();
    public SkillPassportPerformanceDto RecentPerformance { get; set; } = new();
    public List<SkillPassportAchievementDto> Achievements { get; set; } = new();
}

public sealed class SkillPassportStatsDto
{
    public int ContestsCount { get; set; }
    public int AwardsCount { get; set; }
    public int? InstituteRank { get; set; }
    public int TotalPoints { get; set; }
}

public sealed class SkillPassportCertificationDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Issuer { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Type { get; set; } = "Badge";
    public string Category { get; set; } = string.Empty;
    public string BadgeKey { get; set; } = string.Empty;
    public string ColorTheme { get; set; } = string.Empty;
    public string? CredentialId { get; set; }
    public string? CredentialUrl { get; set; }
    public DateTime EarnedAt { get; set; }
    public bool IsVerified { get; set; }
}

public sealed class SkillPassportProficiencyDto
{
    public Guid Id { get; set; }
    public string Skill { get; set; } = string.Empty;
    public int Percentage { get; set; }
}

public sealed class SkillPassportSkillCategoryDto
{
    public string Category { get; set; } = string.Empty;
    public List<SkillPassportSkillItemDto> Skills { get; set; } = new();
}

public sealed class SkillPassportSkillItemDto
{
    public Guid Id { get; set; }
    public string Category { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? IconKey { get; set; }
    public bool IsVerified { get; set; }
    public string Source { get; set; } = string.Empty;
}

public sealed class SkillPassportPerformanceDto
{
    public decimal MonthlyGrowthPercent { get; set; }
    public List<SkillPassportPerformancePointDto> TrendPoints { get; set; } = new();
}

public sealed class SkillPassportPerformancePointDto
{
    public Guid Id { get; set; }
    public string Label { get; set; } = string.Empty;
    public int Score { get; set; }
    public DateTime RecordedAt { get; set; }
}

public sealed class SkillPassportAchievementDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Category { get; set; } = string.Empty;
    public DateTime AchievedAt { get; set; }
}

public sealed class SkillSuggestionDto
{
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? IconKey { get; set; }
    public bool IsRecommended { get; set; }
}
