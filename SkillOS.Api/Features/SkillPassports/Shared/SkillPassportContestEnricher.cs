using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.SkillPassports.DTOs;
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
                ContestTitle = p.Contest!.Title,
                ContestCode = p.Contest.Code,
                ContestStartAtUtc = p.Contest.StartAtUtc,
                p.Contest.AutoIssueCertificate,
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
        var awardsAdded = 0;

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

            if (existingAchievementTitles.Add(item.ContestTitle))
            {
                response.Achievements.Add(new SkillPassportAchievementDto
                {
                    Id = item.Id,
                    Title = item.ContestTitle,
                    Description = item.MaxPoints > 0
                        ? $"Scored {item.TotalScore}/{item.MaxPoints} pts ({scorePercent}%)"
                        : $"Participated ({item.TotalScore} pts)",
                    Category = "Contest",
                    AchievedAt = item.JoinedAtUtc,
                });
            }

            var certTitle = $"{item.ContestTitle} — Verified";
            if (item.AutoIssueCertificate
                && item.MaxPoints > 0
                && item.HasQualifyingSubmission
                && scorePercent >= item.CompletionBenchmark
                && existingCertTitles.Add(certTitle))
            {
                awardsAdded++;
                response.Certifications.Add(new SkillPassportCertificationDto
                {
                    Id = item.Id,
                    Title = certTitle,
                    Issuer = "SkillOS Contests",
                    Description = $"Scored {scorePercent}% (benchmark {item.CompletionBenchmark}%+)",
                    Type = "Badge",
                    Category = "Contest",
                    BadgeKey = "trophy",
                    ColorTheme = "amber",
                    EarnedAt = item.JoinedAtUtc,
                    IsVerified = true,
                });
            }
        }

        if (awardsAdded > 0)
        {
            response.Stats.AwardsCount = Math.Max(response.Stats.AwardsCount, response.Certifications.Count);
        }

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
