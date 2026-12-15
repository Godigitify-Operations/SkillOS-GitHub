using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContestAnalytics;

public sealed class GetLearnerContestAnalyticsHandler
    : IRequestHandler<GetLearnerContestAnalyticsQuery, ErrorOr<LearnerContestAnalyticsDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly IInstituteContestParticipantRepository _participants;
    private readonly IInstituteContestSubmissionRepository _submissions;
    private readonly UserContext _userContext;

    public GetLearnerContestAnalyticsHandler(
        IInstituteContestRepository contests,
        IInstituteContestParticipantRepository participants,
        IInstituteContestSubmissionRepository submissions,
        UserContext userContext)
    {
        _contests = contests;
        _participants = participants;
        _submissions = submissions;
        _userContext = userContext;
    }

    public async Task<ErrorOr<LearnerContestAnalyticsDto>> Handle(
        GetLearnerContestAnalyticsQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        var monthsCount = request.Range?.Trim().ToLowerInvariant() switch
        {
            "3m" => 3,
            "1y" => 12,
            _ => 6,
        };

        if (userId == Guid.Empty)
        {
            return BuildEmptyAnalytics(monthsCount);
        }

        var joinedQuery = _contests.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted
                     && c.Status != "draft"
                     && c.Participants.Any(p => p.UserId == userId && !p.IsDeleted));

        if (!string.IsNullOrWhiteSpace(request.SkillTrack) &&
            !string.Equals(request.SkillTrack, "all", StringComparison.OrdinalIgnoreCase))
        {
            var trackLower = request.SkillTrack.Trim().ToLower();
            joinedQuery = joinedQuery.Where(c =>
                c.Category.ToLower() == trackLower
                || c.Domains.Any(d => d.ToLower() == trackLower));
        }

        var joinedContests = await joinedQuery
            .OrderByDescending(c => c.StartAtUtc)
            .Select(c => new
            {
                c.Id,
                c.Slug,
                c.Title,
                c.Status,
                c.Category,
                c.CompetencyTier,
                c.Domains,
                c.StartAtUtc,
                c.EndAtUtc,
                c.DurationMinutes,
                c.GracePeriodEnabled,
                Problems = c.Problems
                    .Where(p => !p.IsDeleted)
                    .Select(p => new { p.Id, p.Points, p.Tags })
                    .ToList(),
                ParticipantsCount = c.Participants.Count(p => !p.IsDeleted),
                MyParticipant = c.Participants
                    .Where(p => p.UserId == userId && !p.IsDeleted)
                    .Select(p => new { p.Id, p.TotalScore, p.StudentNameSnapshot, p.RollNumberSnapshot })
                    .FirstOrDefault(),
                Rank = 1 + c.Participants.Count(other =>
                    !other.IsDeleted
                    && c.Participants.Any(me =>
                        me.UserId == userId && !me.IsDeleted
                        && (other.TotalScore > me.TotalScore
                            || (other.TotalScore == me.TotalScore && other.PenaltySeconds < me.PenaltySeconds)
                            || (other.TotalScore == me.TotalScore && other.PenaltySeconds == me.PenaltySeconds && other.JoinedAtUtc < me.JoinedAtUtc)))),
            })
            .ToListAsync(cancellationToken);

        var myParticipantIds = joinedContests
            .Where(c => c.MyParticipant is not null)
            .Select(c => c.MyParticipant!.Id)
            .ToList();

        var mySubmissions = myParticipantIds.Count == 0
            ? new()
            : await _submissions.Get()
                .AsNoTracking()
                .Where(s => !s.IsDeleted && myParticipantIds.Contains(s.ParticipantId))
                .Select(s => new { s.ParticipantId, s.ProblemId, s.Verdict })
                .ToListAsync(cancellationToken);

        var solvedProblemIds = mySubmissions
            .Where(s => s.Verdict == "Accepted")
            .Select(s => s.ProblemId)
            .ToHashSet();

        var solvedByParticipant = mySubmissions
            .Where(s => s.Verdict == "Accepted")
            .GroupBy(s => s.ParticipantId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.ProblemId).Distinct().Count());

        var totalSubsByParticipant = mySubmissions
            .GroupBy(s => s.ParticipantId)
            .ToDictionary(g => g.Key, g => g.Count());

        var acceptedSubsByParticipant = mySubmissions
            .Where(s => s.Verdict == "Accepted")
            .GroupBy(s => s.ParticipantId)
            .ToDictionary(g => g.Key, g => g.Count());

        var reportRows = new List<LearnerContestReportRowDto>();
        int inProgressCount = 0;
        int upcomingCount = 0;
        int completedCount = 0;
        int winsCount = 0;
        int top3Count = 0;
        int totalXp = 0;
        int totalSolved = 0;
        int totalProblems = 0;
        int? bestRank = null;
        string bestRankContest = string.Empty;
        int bestRankParticipants = 0;

        foreach (var contest in joinedContests)
        {
            if (contest.MyParticipant is null) continue;

            var myParticipant = contest.MyParticipant;
            var rank = contest.Rank;
            var problemsCount = contest.Problems.Count;
            var solvedCount = solvedByParticipant.GetValueOrDefault(myParticipant.Id, 0);
            var maxPoints = contest.Problems.Sum(p => p.Points);

            totalXp += myParticipant.TotalScore;

            var effectiveStatus = ContestStatusRules.ResolveEffectiveStatus(
                contest.Status,
                contest.StartAtUtc,
                contest.EndAtUtc,
                contest.DurationMinutes,
                contest.GracePeriodEnabled,
                DateTime.UtcNow);
            var isLive = string.Equals(effectiveStatus, "live", StringComparison.OrdinalIgnoreCase);
            var isUpcoming = string.Equals(effectiveStatus, "upcoming", StringComparison.OrdinalIgnoreCase);
            var normalizedStatus = isLive ? "ongoing" : isUpcoming ? "upcoming" : "completed";

            if (isLive) inProgressCount++;
            else if (isUpcoming) upcomingCount++;
            else completedCount++;

            var scorePercent = maxPoints > 0
                ? Math.Min(100, (int)Math.Round((double)myParticipant.TotalScore / maxPoints * 100))
                : (problemsCount > 0 ? Math.Min(100, (int)Math.Round((double)solvedCount / problemsCount * 100)) : 0);

            var subTotal = totalSubsByParticipant.GetValueOrDefault(myParticipant.Id, 0);
            var subAccepted = acceptedSubsByParticipant.GetValueOrDefault(myParticipant.Id, 0);
            var accuracyPercent = subTotal > 0
                ? (int)Math.Round((double)subAccepted / subTotal * 100)
                : (problemsCount > 0 ? Math.Min(100, (int)Math.Round((double)solvedCount / problemsCount * 100)) : 0);

            int? effectiveRank = normalizedStatus == "completed" && myParticipant.TotalScore > 0
                ? rank
                : null;

            if (normalizedStatus == "completed")
            {
                if (effectiveRank == 1) winsCount++;
                if (effectiveRank is <= 3) top3Count++;
                totalSolved += solvedCount;
                totalProblems += problemsCount;

                if (effectiveRank.HasValue && (!bestRank.HasValue || effectiveRank.Value < bestRank.Value))
                {
                    bestRank = effectiveRank.Value;
                    bestRankContest = contest.Title;
                    bestRankParticipants = contest.ParticipantsCount;
                }
            }

            reportRows.Add(new LearnerContestReportRowDto(
                contest.Id,
                myParticipant.Id,
                myParticipant.StudentNameSnapshot,
                myParticipant.RollNumberSnapshot,
                myParticipant.TotalScore,
                maxPoints,
                contest.Slug,
                contest.Title,
                string.IsNullOrWhiteSpace(contest.Category) ? "General" : contest.Category,
                string.IsNullOrWhiteSpace(contest.CompetencyTier) ? "Intermediate" : contest.CompetencyTier,
                contest.StartAtUtc.ToString("O", CultureInfo.InvariantCulture),
                effectiveRank,
                contest.ParticipantsCount,
                solvedCount,
                problemsCount,
                scorePercent,
                accuracyPercent,
                normalizedStatus));
        }

        var completedReports = reportRows.Where(r => r.Status == "completed").ToList();
        var participatedOnlyCount = Math.Max(0, completedCount - top3Count);
        var attemptedCount = inProgressCount + completedCount;

        var avgScore = completedReports.Count > 0
            ? Math.Round(completedReports.Average(r => r.ScorePercent), 1)
            : 0;

        var overallAccuracy = totalProblems > 0
            ? Math.Round((double)totalSolved / totalProblems * 100, 1)
            : 0;

        var bestRankLabel = bestRank.HasValue ? FormatOrdinal(bestRank.Value) : "—";
        var bestRankContext = bestRank.HasValue
            ? $"{bestRankContest} • {bestRankParticipants:N0} learners"
            : "No completed contests yet";

        var now = DateTime.UtcNow;
        var currentWindowStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc)
            .AddMonths(-(monthsCount - 1));
        var currentWindowEnd = currentWindowStart.AddMonths(monthsCount);
        var previousWindowStart = currentWindowStart.AddMonths(-monthsCount);

        var attemptedReports = reportRows.Where(r => r.Status != "upcoming").ToList();

        var monthlySeries = new List<LearnerAnalyticsMonthlyPointDto>();
        for (int i = monthsCount - 1; i >= 0; i--)
        {
            var targetMonth = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc).AddMonths(-i);
            var monthLabel = targetMonth.ToString("MMM", CultureInfo.InvariantCulture);

            var attemptedInMonth = attemptedReports.Where(r =>
            {
                if (!DateTime.TryParse(r.AttemptDateIso, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var dt))
                    return false;
                return dt.Year == targetMonth.Year && dt.Month == targetMonth.Month;
            }).ToList();

            var completedInMonth = attemptedInMonth.Where(r => r.Status == "completed").ToList();
            var monthAvg = completedInMonth.Count > 0 ? Math.Round(completedInMonth.Average(r => r.ScorePercent), 1) : 0;
            monthlySeries.Add(new LearnerAnalyticsMonthlyPointDto(monthLabel, attemptedInMonth.Count, monthAvg));
        }

        int currentPeriodAttempted = 0;
        int previousPeriodAttempted = 0;
        foreach (var report in attemptedReports)
        {
            if (!DateTime.TryParse(report.AttemptDateIso, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var dt))
                continue;

            if (dt >= currentWindowStart && dt < currentWindowEnd)
                currentPeriodAttempted++;
            else if (dt >= previousWindowStart && dt < currentWindowStart)
                previousPeriodAttempted++;
        }

        var growthPercent = previousPeriodAttempted > 0
            ? (int)Math.Round((double)(currentPeriodAttempted - previousPeriodAttempted) / previousPeriodAttempted * 100)
            : (currentPeriodAttempted > 0 ? 100 : 0);

        var skillStats = new Dictionary<string, (string Label, int Solved, int Total)>(StringComparer.OrdinalIgnoreCase);
        var completedContestIds = completedReports.Select(r => r.ContestId).ToHashSet();

        foreach (var contest in joinedContests.Where(c => completedContestIds.Contains(c.Id)))
        {
            var fallbackSkills = contest.Domains
                .Where(d => !string.IsNullOrWhiteSpace(d))
                .Select(d => d.Trim())
                .ToList();
            if (fallbackSkills.Count == 0)
            {
                fallbackSkills.Add(string.IsNullOrWhiteSpace(contest.Category) ? "General" : contest.Category.Trim());
            }

            foreach (var problem in contest.Problems)
            {
                var problemSkills = problem.Tags
                    .Where(t => !string.IsNullOrWhiteSpace(t))
                    .Select(t => t.Trim())
                    .ToList();
                var skills = (problemSkills.Count > 0 ? problemSkills : fallbackSkills)
                    .Distinct(StringComparer.OrdinalIgnoreCase);

                var isSolved = solvedProblemIds.Contains(problem.Id);
                foreach (var skill in skills)
                {
                    if (!skillStats.TryGetValue(skill, out var entry))
                    {
                        entry = (skill, 0, 0);
                    }
                    skillStats[skill] = (entry.Label, entry.Solved + (isSolved ? 1 : 0), entry.Total + 1);
                }
            }
        }

        var skillMastery = skillStats.Values
            .Where(x => x.Total > 0)
            .Select(x => new
            {
                Dto = new LearnerSkillMasteryDto(x.Label, (int)Math.Round((double)x.Solved / x.Total * 100)),
                x.Total,
            })
            .OrderByDescending(x => x.Dto.AccuracyPercent)
            .ThenByDescending(x => x.Total)
            .Take(4)
            .Select(x => x.Dto)
            .ToList();

        var peakScore = completedReports.Count > 0 ? completedReports.Max(r => r.ScorePercent) : 0;

        return new LearnerContestAnalyticsDto(
            AttemptedCount: attemptedCount,
            InProgressCount: inProgressCount,
            UpcomingCount: upcomingCount,
            CompletedCount: completedCount,
            WinsCount: winsCount,
            Top3Count: top3Count,
            ParticipatedOnlyCount: participatedOnlyCount,
            TotalXp: totalXp,
            AverageScorePercent: avgScore,
            BestRankLabel: bestRankLabel,
            BestRankContext: bestRankContext,
            OverallAccuracyPercent: overallAccuracy,
            TotalSolvedCount: totalSolved,
            TotalProblemsCount: totalProblems,
            GrowthPercent: growthPercent,
            PeakScorePercent: peakScore,
            MonthlySeries: monthlySeries,
            SkillMastery: skillMastery,
            RecentReports: completedReports.Take(10).ToList());
    }

    private static string FormatOrdinal(int rank) => rank switch
    {
        1 => "1st Place",
        2 => "2nd Place",
        3 => "3rd Place",
        _ => $"#{rank}",
    };

    private static LearnerContestAnalyticsDto BuildEmptyAnalytics(int monthsCount)
    {
        var now = DateTime.UtcNow;
        var monthly = Enumerable.Range(0, monthsCount)
            .Select(idx =>
            {
                var dt = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc)
                    .AddMonths(-(monthsCount - 1 - idx));
                return new LearnerAnalyticsMonthlyPointDto(
                    dt.ToString("MMM", CultureInfo.InvariantCulture),
                    0,
                    0);
            })
            .ToList();

        return new LearnerContestAnalyticsDto(
            AttemptedCount: 0,
            InProgressCount: 0,
            UpcomingCount: 0,
            CompletedCount: 0,
            WinsCount: 0,
            Top3Count: 0,
            ParticipatedOnlyCount: 0,
            TotalXp: 0,
            AverageScorePercent: 0,
            BestRankLabel: "—",
            BestRankContext: "No completed contests yet",
            OverallAccuracyPercent: 0,
            TotalSolvedCount: 0,
            TotalProblemsCount: 0,
            GrowthPercent: 0,
            PeakScorePercent: 0,
            MonthlySeries: monthly,
            SkillMastery: Array.Empty<LearnerSkillMasteryDto>(),
            RecentReports: Array.Empty<LearnerContestReportRowDto>());
    }
}
