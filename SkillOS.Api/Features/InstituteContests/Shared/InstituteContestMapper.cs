using System.Globalization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Api.Features.InstituteContests.Shared;

public static class InstituteContestMapper
{
    public static InstituteContestDto ToDto(
        InstituteContest contest,
        IReadOnlyDictionary<Guid, int>? cohortEnrolledCounts = null)
    {
        var problems = contest.Problems
            .Where(p => !p.IsDeleted)
            .OrderBy(p => p.DisplayOrder)
            .ThenBy(p => p.Code, StringComparer.OrdinalIgnoreCase)
            .Select(p => new InstituteContestProblemDto(
                p.Id,
                p.Code,
                p.Title,
                p.Difficulty,
                p.Points,
                p.TestCasesCount,
                p.HiddenCasesCount,
                p.Tags,
                SolvedCount: 0,
                AttemptsCount: 0))
            .ToList();

        var cohorts = contest.Cohorts
            .Where(c => !c.IsDeleted)
            .Select(c => new InstituteContestCohortDto(c.CohortId, c.CohortNameSnapshot))
            .ToList();

        var enrolledCount = cohortEnrolledCounts is null
            ? 0
            : cohorts.Sum(c => cohortEnrolledCounts.GetValueOrDefault(c.Id, 0));

        var cohortName = cohorts.Count > 0
            ? string.Join(" • ", cohorts.Select(c => c.Name))
            : "All Cohorts";

        var batchDetail = cohorts.Count > 0
            ? $"{cohorts.Count} {(cohorts.Count == 1 ? "Cohort" : "Cohorts")}"
            : "Institute-wide";

        var proctoringTags = new List<string>();
        if (contest.FullScreenEnforcement) proctoringTags.Add("Fullscreen");
        if (contest.TabSwitchMonitor) proctoringTags.Add("Tab Lock");
        if (contest.ClipboardLock) proctoringTags.Add("Clipboard Lock");
        if (contest.AiPlagiarismScan) proctoringTags.Add("Plagiarism Scan");

        var proctoringPreset = proctoringTags.Count > 0
            ? string.Join(" + ", proctoringTags)
            : "Standard Proctoring";

        var scheduleSummary = contest.Status switch
        {
            "draft" => "Not Scheduled (Draft)",
            "ended" => "Ended",
            "live" => "Live Now",
            _ => contest.StartAtUtc.ToString("MMM dd, HH:mm 'UTC'", CultureInfo.InvariantCulture),
        };

        return new InstituteContestDto(
            contest.Id,
            contest.Slug,
            contest.Code,
            contest.Title,
            contest.Subtitle,
            contest.SeriesName,
            contest.Guidelines,
            contest.Category,
            contest.CompetencyTier,
            contest.CompetencyTier,
            contest.Scope,
            contest.Domains,
            contest.Environments,
            cohortName,
            batchDetail,
            cohorts,
            enrolledCount,
            ActiveCount: 0,
            ProblemsCount: problems.Count,
            TotalPoints: problems.Sum(p => p.Points),
            DurationMinutes: contest.DurationMinutes,
            ScheduleSummary: scheduleSummary,
            StartIso: contest.StartAtUtc.ToString("O"),
            EndIso: contest.EndAtUtc?.ToString("O"),
            FlexibleStartWindow: contest.FlexibleStartWindow,
            SessionType: contest.SessionType,
            GracePeriodEnabled: contest.GracePeriodEnabled,
            Status: contest.Status,
            ProctoringPreset: proctoringPreset,
            IntegrityPercent: null,
            FlaggedCount: 0,
            SubmissionsCount: 0,
            AcceptanceRate: 0,
            ScoringStyle: contest.ScoringStyle,
            ScoringModel: contest.ScoringModel,
            Languages: contest.Languages,
            VirtualReplay: contest.VirtualReplay,
            RealTimeLeaderboard: contest.RealTimeLeaderboard,
            FreezeLeaderboardMinutes: contest.FreezeLeaderboardMinutes,
            AnonymousHandles: contest.AnonymousHandles,
            TabSwitchLimit: contest.TabSwitchLimit,
            FullScreenEnforcement: contest.FullScreenEnforcement,
            DisableClipboard: contest.ClipboardLock,
            WinnowingScan: contest.AiPlagiarismScan,
            PartialCreditEvaluation: contest.PartialCreditEvaluation,
            AutoIssueCertificate: contest.AutoIssueCertificate,
            CompletionBenchmark: contest.CompletionBenchmark,
            ProgrammeCourseId: contest.ProgrammeCourseId,
            LinkedCourseLabel: contest.LinkedCourseLabel,
            Problems: problems);
    }
}
