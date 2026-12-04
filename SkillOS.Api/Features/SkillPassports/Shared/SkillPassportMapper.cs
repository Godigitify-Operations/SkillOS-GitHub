using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Domain.SkillPassport;
using SkillOS.Services.Configuration;

namespace SkillOS.Api.Features.SkillPassports.Shared;

public static class SkillPassportMapper
{
    public static string ResolveShareBaseUrl(AppConfiguration? appConfig)
    {
        var baseUrl = !string.IsNullOrWhiteSpace(appConfig?.SiteUrl)
            ? appConfig.SiteUrl.TrimEnd('/')
            : (appConfig?.Cors.AllowedOrigins.FirstOrDefault()?.TrimEnd('/') ?? "http://localhost:3000");

        return $"{baseUrl}/passport";
    }
    public static readonly string[] SkillGraphOrder =
    [
        "DSA",
        "Web & APIs",
        "Databases",
        "AI & Data",
        "Cloud & DevOps",
        "System Design",
    ];

    public static string NormalizeSkillGraphDomain(string domainName)
    {
        var trimmed = domainName.Trim();
        var exact = SkillGraphOrder.FirstOrDefault(d => d.Equals(trimmed, StringComparison.OrdinalIgnoreCase));
        if (exact != null)
            return exact;

        return trimmed.ToLowerInvariant() switch
        {
            "backend" or "apis" => "Web & APIs",
            "cloud" => "Cloud & DevOps",
            _ => trimmed,
        };
    }

    public static SkillPassportResponse ToResponse(SkillPassport passport, string shareBaseUrl)
    {
        var learner = passport.Learner;
        var user = passport.User;

        var fullName = !string.IsNullOrWhiteSpace(learner?.FullName)
            ? learner.FullName.Trim()
            : (!string.IsNullOrWhiteSpace(user?.UserName) && !user.UserName.Contains('@')
                ? user.UserName
                : "Learner");

        var coursePart = learner?.Course?.Name ?? learner?.CustomCourse ?? learner?.EducationStage;
        var institutionPart =
            learner?.University?.Name ??
            learner?.Institution?.GetEntityName() ??
            learner?.Institution?.Name ??
            learner?.CustomInstitution;

        var educationParts = new[] { coursePart, institutionPart }
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s!.Trim())
            .ToArray();

        var educationSummary = educationParts.Length > 0
            ? string.Join(" \u2022 ", educationParts)
            : "Learner on Techlearns";

        var activeSkills = passport.Skills
            .Where(s => !s.IsDeleted)
            .OrderBy(s => s.DisplayOrder)
            .ThenBy(s => s.CreatedAt)
            .ToList();

        var groupedSkills = activeSkills
            .GroupBy(s => s.Category)
            .ToDictionary(g => g.Key, g => g.ToList());

        var skillCategories = new List<SkillPassportSkillCategoryDto>();

        foreach (var category in SkillCategoryExtensions.OrderedValues)
        {
            groupedSkills.TryGetValue(category, out var items);
            var displayName = category.ToDisplayName();
            skillCategories.Add(new SkillPassportSkillCategoryDto
            {
                Category = displayName,
                Skills = (items ?? []).Select(s => MapSkill(s, displayName)).ToList(),
            });
            groupedSkills.Remove(category);
        }

        foreach (var extra in groupedSkills)
        {
            var displayName = extra.Key.ToDisplayName();
            skillCategories.Add(new SkillPassportSkillCategoryDto
            {
                Category = displayName,
                Skills = extra.Value.Select(s => MapSkill(s, displayName)).ToList(),
            });
        }

        return new SkillPassportResponse
        {
            Id = passport.Id,
            PublicHandle = passport.PublicHandle,
            FullName = fullName,
            EducationSummary = educationSummary,
            TitleBadge = passport.TitleBadge,
            IsVerified = passport.IsVerified,
            IsPublic = passport.IsPublic,
            ShareUrl = $"{shareBaseUrl.TrimEnd('/')}/{passport.PublicHandle}",
            Stats = new SkillPassportStatsDto
            {
                ContestsCount = passport.ContestsCount,
                AwardsCount = passport.AwardsCount,
                InstituteRank = passport.InstituteRank,
                TotalPoints = passport.TotalPoints,
            },
            Certifications = passport.EarnedBadges
                .Where(lb => !lb.IsDeleted &&
                             lb.IsActive &&
                             lb.IsVisibleOnPassport &&
                             lb.BadgeDefinition is { IsDeleted: false, IsActive: true })
                .OrderBy(lb => lb.DisplayOrder > 0 ? lb.DisplayOrder : lb.BadgeDefinition!.DisplayOrder)
                .ThenByDescending(lb => lb.EarnedAt)
                .Select(lb =>
                {
                    var def = lb.BadgeDefinition!;
                    return new SkillPassportCertificationDto
                    {
                        Id = lb.Id,
                        Title = lb.CustomTitle ?? def.Title,
                        Issuer = lb.CustomIssuer ?? def.Issuer,
                        Description = def.Description,
                        Type = def.Type.ToString(),
                        Category = def.Category,
                        BadgeKey = def.BadgeKey,
                        ColorTheme = def.ColorTheme,
                        CredentialId = lb.CredentialId,
                        CredentialUrl = lb.CredentialUrl,
                        EarnedAt = lb.EarnedAt,
                        IsVerified = def.TriggerType != BadgeTriggerType.Manual,
                    };
                })
                .ToList(),
            SkillGraph = MapSkillGraph(passport.SkillProficiencies),
            SkillCategories = skillCategories,
            RecentPerformance = new SkillPassportPerformanceDto
            {
                MonthlyGrowthPercent = passport.MonthlyGrowthPercent,
                TrendPoints = passport.PerformanceHistory
                    .Where(ph => !ph.IsDeleted)
                    .OrderBy(ph => ph.DisplayOrder)
                    .Select(ph => new SkillPassportPerformancePointDto
                    {
                        Id = ph.Id,
                        Label = ph.PeriodLabel,
                        Score = ph.Score,
                        RecordedAt = ph.RecordedAt,
                    })
                    .ToList(),
            },
            Achievements = passport.Achievements
                .Where(a => !a.IsDeleted)
                .OrderBy(a => a.DisplayOrder)
                .Select(a => new SkillPassportAchievementDto
                {
                    Id = a.Id,
                    Title = a.Title,
                    Description = a.Description,
                    Category = a.Category,
                    AchievedAt = a.AchievedAt,
                })
                .ToList(),
        };
    }

    private static List<SkillPassportProficiencyDto> MapSkillGraph(IEnumerable<SkillPassportProficiency> proficiencies)
    {
        var activeRows = proficiencies
            .Where(sp => !sp.IsDeleted)
            .OrderBy(sp => sp.DisplayOrder)
            .ToList();

        var byDomain = new Dictionary<string, (Guid Id, string Domain, int Percentage)>(StringComparer.OrdinalIgnoreCase);

        foreach (var row in activeRows)
        {
            var normalized = NormalizeSkillGraphDomain(row.DomainName);
            if (byDomain.TryGetValue(normalized, out var existing))
            {
                byDomain[normalized] = (existing.Id, normalized, Math.Max(existing.Percentage, row.Percentage));
            }
            else
            {
                byDomain[normalized] = (row.Id, normalized, row.Percentage);
            }
        }

        var result = new List<SkillPassportProficiencyDto>();

        foreach (var domain in SkillGraphOrder)
        {
            if (byDomain.Remove(domain, out var dbEntry))
            {
                result.Add(new SkillPassportProficiencyDto
                {
                    Id = dbEntry.Id,
                    Skill = dbEntry.Domain,
                    Percentage = dbEntry.Percentage,
                });
            }
            else
            {
                result.Add(new SkillPassportProficiencyDto
                {
                    Id = Guid.Empty,
                    Skill = domain,
                    Percentage = 0,
                });
            }
        }

        // Preserve any additional proficiency domains stored in tbl_skill_passport_proficiencies
        foreach (var extra in byDomain.Values)
        {
            result.Add(new SkillPassportProficiencyDto
            {
                Id = extra.Id,
                Skill = extra.Domain,
                Percentage = extra.Percentage,
            });
        }

        return result;
    }

    private static SkillPassportSkillItemDto MapSkill(SkillPassportSkill skill, string normalizedCategory) => new()
    {
        Id = skill.Id,
        Category = normalizedCategory,
        Name = skill.SkillName,
        IconKey = skill.IconKey,
        IsVerified = skill.IsVerified,
        Source = skill.Source,
    };
}
