using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Enum;
using SkillOS.Domain.SkillPassport;
using SkillOS.Persistance;

namespace SkillOS.Api.Features.SkillPassports.Shared;

public static class SkillPassportContestEnricher
{
    public static async Task EnrichAsync(
        ApplicationDbContext db,
        Guid userId,
        SkillPassportResponse response,
        CancellationToken ct)
    {
        if (userId == Guid.Empty)
        {
            return;
        }

        var participations = await db.InstituteContestParticipants
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.UserId == userId && p.Contest != null && !p.Contest.IsDeleted)
            .OrderBy(p => p.Contest!.StartAtUtc)
            .Select(p => new
            {
                p.Id,
                p.ContestId,
                p.TotalScore,
                p.JoinedAtUtc,
                p.CompletedAtUtc,
                ContestTitle = p.Contest!.Title,
                ContestCode = p.Contest.Code,
                ContestStartAtUtc = p.Contest.StartAtUtc,
                p.Contest.CompletionBenchmark,
                MaxPoints = p.Contest.Problems.Where(pr => !pr.IsDeleted).Sum(pr => pr.Points),
                HasJudgedSubmission = p.Contest.Submissions.Any(
                    s => !s.IsDeleted && s.ParticipantId == p.Id && s.Verdict != "Pending"),
                HasQualifyingSubmission = p.Contest.Submissions.Any(
                    s => !s.IsDeleted && s.ParticipantId == p.Id && (s.Verdict == "Accepted" || s.Verdict == "Partial")),
            })
            .ToListAsync(ct);

        if (participations.Count == 0)
        {
            return;
        }

        var totalContestScore = participations.Sum(x => x.TotalScore);
        response.Stats.ContestsCount = Math.Max(response.Stats.ContestsCount, participations.Count);
        response.Stats.TotalPoints = Math.Max(response.Stats.TotalPoints, totalContestScore);

        var attempted = participations
            .Where(x => x.HasJudgedSubmission || x.TotalScore > 0)
            .ToList();

        if (attempted.Count == 0)
        {
            return;
        }

        var existingAchievementTitles = response.Achievements
            .Select(a => a.Title)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var existingCertTitles = response.Certifications
            .Select(c => c.Title)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var addTrendPoints = response.RecentPerformance.TrendPoints.Count == 0;
        foreach (var item in attempted)
        {
            var scorePercent = item.MaxPoints > 0
                ? Math.Clamp((int)Math.Round(100.0 * item.TotalScore / item.MaxPoints), 0, 100)
                : 0;

            if (addTrendPoints)
            {
                response.RecentPerformance.TrendPoints.Add(new SkillPassportPerformancePointDto
                {
                    Id = item.Id,
                    Label = item.ContestCode,
                    Score = scorePercent,
                    RecordedAt = item.ContestStartAtUtc,
                });
            }

            var certTitle = $"{item.ContestTitle} — Verified";
            // Contest badges follow the published score benchmark. The separate certificate
            // setting is an upcoming certificate feature and must not suppress Skill Passport badges.
            if (item.CompletedAtUtc.HasValue
                && item.MaxPoints > 0
                && item.HasQualifyingSubmission
                && scorePercent >= item.CompletionBenchmark)
            {
                var existingAward = await db.LearnerBadges
                    .AsNoTracking()
                    .FirstOrDefaultAsync(
                        badge => !badge.IsDeleted
                            && badge.SkillPassportId == response.Id
                            && badge.SourceType == BadgeSourceType.Contest
                            && badge.SourceId == item.Id,
                        ct);

                var definitionKey = $"contest_{item.ContestId:N}";
                var definition = await db.BadgeDefinitions
                    .FirstOrDefaultAsync(badge => !badge.IsDeleted && badge.Key == definitionKey, ct);

                if (definition is null)
                {
                    var definitionTitle = item.ContestTitle.Length > 160
                        ? item.ContestTitle[..160]
                        : item.ContestTitle;
                    definition = BadgeDefinition.Create(
                        key: definitionKey,
                        title: definitionTitle,
                        type: BadgeType.Badge,
                        category: "Contests",
                        badgeKey: "trophy",
                        colorTheme: "amber",
                        issuer: "SkillOS Contests",
                        triggerType: BadgeTriggerType.Automatic);
                    db.BadgeDefinitions.Add(definition);
                }

                var badgeId = existingAward?.Id ?? Guid.CreateVersion7();
                if (existingAward is null)
                {
                    db.LearnerBadges.Add(LearnerBadge.Create(
                        skillPassportId: response.Id,
                        badgeDefinitionId: definition.Id,
                        earnedAt: item.CompletedAtUtc.Value,
                        sourceType: BadgeSourceType.Contest,
                        sourceId: item.Id,
                        awardKey: $"contest:{item.ContestId:N}",
                        customTitle: certTitle.Length > 160 ? certTitle[..160] : certTitle,
                        customIssuer: "SkillOS Contests"));
                }

                try
                {
                    await db.SaveChangesAsync(ct);
                }
                catch (DbUpdateException)
                {
                    // Concurrent passport reads may attempt the same idempotent award.
                    foreach (var entry in db.ChangeTracker.Entries()
                                 .Where(entry => entry.State == EntityState.Added).ToList())
                    {
                        entry.State = EntityState.Detached;
                    }

                    var persistedAward = await db.LearnerBadges
                        .AsNoTracking()
                        .FirstOrDefaultAsync(
                            badge => !badge.IsDeleted
                                && badge.SkillPassportId == response.Id
                                && badge.SourceType == BadgeSourceType.Contest
                                && badge.SourceId == item.Id,
                            ct);
                    if (persistedAward is null) throw;
                    badgeId = persistedAward.Id;
                }

                if (existingCertTitles.Add(certTitle))
                {
                    response.Certifications.Add(new SkillPassportCertificationDto
                    {
                        Id = badgeId,
                        Title = certTitle,
                        Issuer = "SkillOS Contests",
                        Description = $"Scored {scorePercent}% (benchmark {item.CompletionBenchmark}%+)",
                        Type = "Badge",
                        Category = "Contest",
                        BadgeKey = "trophy",
                        ColorTheme = "amber",
                        EarnedAt = item.CompletedAtUtc.Value,
                        IsVerified = true,
                    });
                }
            }
        }

        void TryAddMilestone(string key, string title, string description, string category, DateTime achievedAt)
        {
            if (!existingAchievementTitles.Add(title)) return;
            var hash = System.Security.Cryptography.MD5.HashData(System.Text.Encoding.UTF8.GetBytes($"skillos-milestone:{key}"));
            response.Achievements.Add(new SkillPassportAchievementDto
            {
                Id = new Guid(hash),
                Title = title,
                Description = description,
                Category = category,
                AchievedAt = achievedAt,
            });
        }

        TryAddMilestone(
            "first-contest",
            "First Contest Attempted",
            $"Submitted your first coding contest ({attempted[0].ContestTitle})",
            "Contest",
            attempted[0].JoinedAtUtc);

        var firstCompleted = attempted.FirstOrDefault(x => x.CompletedAtUtc.HasValue);
        if (firstCompleted is not null)
        {
            TryAddMilestone(
                "assessment-finisher",
                "Assessment Finisher",
                $"Completed and submitted {firstCompleted.ContestTitle}",
                "Contest",
                firstCompleted.CompletedAtUtc!.Value);
        }

        if (attempted.Count >= 3)
        {
            TryAddMilestone(
                "multi-contest",
                "Multi-Contest Competitor",
                $"Participated in {attempted.Count} coding contests and assessments",
                "Contest",
                attempted[2].JoinedAtUtc);
        }

        var highScoreItem = attempted
            .Select(x => new
            {
                Item = x,
                Pct = x.MaxPoints > 0 ? Math.Clamp((int)Math.Round(100.0 * x.TotalScore / x.MaxPoints), 0, 100) : 0,
            })
            .Where(x => x.Item.MaxPoints > 0 && x.Pct >= 80)
            .OrderByDescending(x => x.Pct)
            .FirstOrDefault();

        if (highScoreItem is not null)
        {
            TryAddMilestone(
                "high-scorer-80",
                "High Scorer (80%+)",
                $"Scored {highScoreItem.Pct}% in {highScoreItem.Item.ContestTitle}",
                "Performance",
                highScoreItem.Item.JoinedAtUtc);
        }

        var perfectItem = attempted.FirstOrDefault(x => x.MaxPoints > 0 && x.TotalScore >= x.MaxPoints);
        if (perfectItem is not null)
        {
            TryAddMilestone(
                "perfect-score",
                "Perfect Contest Score",
                $"Achieved 100% score in {perfectItem.ContestTitle}",
                "Performance",
                perfectItem.JoinedAtUtc);
        }

        if (totalContestScore >= 100)
        {
            TryAddMilestone(
                "points-100",
                "100+ Contest Points",
                $"Earned {totalContestScore} total points across SkillOS contests",
                "Points",
                attempted[^1].JoinedAtUtc);
        }

        response.Stats.AwardsCount = Math.Max(response.Stats.AwardsCount, response.Certifications.Count);

        if (addTrendPoints && response.RecentPerformance.TrendPoints.Count >= 2)
        {
            var first = response.RecentPerformance.TrendPoints[0].Score;
            var last = response.RecentPerformance.TrendPoints[^1].Score;
            if (first > 0)
            {
                response.RecentPerformance.MonthlyGrowthPercent = Math.Round((decimal)(last - first) / first * 100m, 1);
            }
        }
    }
}
