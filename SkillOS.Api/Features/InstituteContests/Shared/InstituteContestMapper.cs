using System.Globalization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Api.Features.InstituteContests.Shared;

public sealed record ContestAggregateMetrics(
    int ActiveCount,
    int CleanParticipantsCount,
    int SubmissionsCount,
    int AcceptedCount,
    int FlaggedCount,
    IReadOnlyDictionary<Guid, (int SolvedCount, int AttemptsCount)>? ProblemStats = null);

public static class InstituteContestMapper
{
    public static InstituteContestDto ToDto(
        InstituteContest contest,
        IReadOnlyDictionary<Guid, int>? cohortEnrolledCounts = null,
        ContestAggregateMetrics? metrics = null,
        int? instituteTotalLearners = null)
    {
        var activeSubmissions = contest.Submissions.Where(s => !s.IsDeleted).ToList();
        var activeParticipants = contest.Participants.Where(p => !p.IsDeleted).ToList();
        var activeAlerts = contest.IntegrityAlerts.Where(a => !a.IsDeleted).ToList();

        var problems = contest.Problems
            .Where(p => !p.IsDeleted)
            .OrderBy(p => p.DisplayOrder)
            .ThenBy(p => p.Code, StringComparer.OrdinalIgnoreCase)
            .Select(p =>
            {
                int solvedCount;
                int attemptsCount;
                if (metrics?.ProblemStats is not null && metrics.ProblemStats.TryGetValue(p.Id, out var stat))
                {
                    solvedCount = stat.SolvedCount;
                    attemptsCount = stat.AttemptsCount;
                }
                else
                {
                    var problemSubs = activeSubmissions.Where(s => s.ProblemId == p.Id).ToList();
                    solvedCount = problemSubs
                        .Where(s => string.Equals(s.Verdict, "Accepted", StringComparison.OrdinalIgnoreCase))
                        .Select(s => s.ParticipantId)
                        .Distinct()
                        .Count();
                    attemptsCount = problemSubs.Count;
                }

                var mappedTestCases = p.TestCases
                    .Where(tc => !tc.IsDeleted)
                    .OrderBy(tc => tc.OrderIndex)
                    .Select(tc => new ContestProblemTestCaseDto(
                        tc.Id,
                        tc.Title,
                        tc.Input,
                        tc.ExpectedOutput,
                        tc.IsHidden,
                        tc.PointsWeight))
                    .ToList();

                return new InstituteContestProblemDto(
                    p.Id,
                    p.Code,
                    p.Title,
                    p.Difficulty,
                    p.Points,
                    p.TestCasesCount,
                    p.HiddenCasesCount,
                    p.Tags,
                    SolvedCount: solvedCount,
                    AttemptsCount: attemptsCount,
                    Description: p.Description,
                    SetupSql: p.SetupSql,
                    TestCases: mappedTestCases.Count > 0 ? mappedTestCases : null,
                    RunnerTemplateOverrides: ContestStarterTemplates.GetExplicitRunnerOverrides(
                        p.RunnerTemplateOverrides, p.FunctionSignature),
                    FunctionSignature: p.FunctionSignature is null
                        ? null
                        : new ProblemFunctionSignatureDto(
                            p.FunctionSignature.FunctionName,
                            p.FunctionSignature.ReturnType,
                            p.FunctionSignature.Parameters
                                .Select(param => new ProblemFunctionParameterDto(param.Name, param.Type))
                                .ToList()));
            })
            .ToList();

        var cohorts = contest.Cohorts
            .Where(c => !c.IsDeleted)
            .Select(c => new InstituteContestCohortDto(c.CohortId, c.CohortNameSnapshot))
            .ToList();

        var activeCount = metrics?.ActiveCount ?? activeParticipants.Count;
        var cleanCount = metrics?.CleanParticipantsCount ?? activeParticipants.Count(p => p.TabSwitches == 0);
        var isPublic = string.Equals(contest.Scope, "public", StringComparison.OrdinalIgnoreCase);
        var isGlobal = !contest.UniversityId.HasValue;

        var eligibleLearnerCount = cohorts.Count > 0
            ? (cohortEnrolledCounts is null ? 0 : cohorts.Sum(c => cohortEnrolledCounts.GetValueOrDefault(c.Id, 0)))
            : (instituteTotalLearners ?? activeCount);
        // Never render a participant total whose denominator is smaller than actual registrations.
        // This can happen for public/global contests where the institute learner pool is zero.
        var enrolledCount = Math.Max(eligibleLearnerCount, activeCount);

        var cohortName = cohorts.Count > 0
            ? string.Join(" • ", cohorts.Select(c => c.Name))
            : (isGlobal ? "Global Contest" : (isPublic ? "Public Invitational" : "All Cohorts"));

        var batchDetail = cohorts.Count > 0
            ? $"{cohorts.Count} {(cohorts.Count == 1 ? "Cohort" : "Cohorts")}"
            : (isGlobal ? "Global / Open" : (isPublic ? "External / Open" : "Institute-wide"));

        var proctoringTags = new List<string>();
        if (contest.FullScreenEnforcement) proctoringTags.Add("Fullscreen");
        if (contest.TabSwitchMonitor) proctoringTags.Add("Tab Lock");
        if (contest.ClipboardLock) proctoringTags.Add("Clipboard Lock");
        if (contest.AiPlagiarismScan) proctoringTags.Add("Plagiarism Scan");

        var proctoringPreset = proctoringTags.Count > 0
            ? string.Join(" + ", proctoringTags)
            : "Standard Proctoring";

        var categoryLabel = contest.Category.ToLowerInvariant() switch
        {
            "sprint" => "Timed Sprint",
            "exam" => "Semester Exam",
            "hackathon" => "Hackathon",
            "lab" => "Lab Evaluation",
            "sql" => "Timed Lab",
            "placement" => "Placement Mock",
            _ => contest.Category,
        };

        var effectiveStatus = ContestStatusRules.ResolveEffectiveStatus(contest, DateTime.UtcNow);
        var scheduleSummary = effectiveStatus switch
        {
            "draft" => "Not Scheduled (Draft)",
            "ended" => (contest.EndAtUtc ?? contest.StartAtUtc).ToString("MMM dd, HH:mm 'UTC'", CultureInfo.InvariantCulture),
            "live" => "Live Now",
            _ => contest.StartAtUtc.ToString("MMM dd, HH:mm 'UTC'", CultureInfo.InvariantCulture),
        };

        var submissionsCount = metrics?.SubmissionsCount ?? activeSubmissions.Count;
        var acceptedCount = metrics?.AcceptedCount ?? activeSubmissions.Count(s =>
            string.Equals(s.Verdict, "Accepted", StringComparison.OrdinalIgnoreCase));
        var acceptanceRate = submissionsCount > 0
            ? (int)Math.Round(100.0 * acceptedCount / submissionsCount)
            : 0;
        var flaggedCount = metrics?.FlaggedCount ?? activeAlerts.Count(a => !a.IsResolved);
        int? integrityPercent = activeCount > 0
            ? Math.Max(0, (int)Math.Round(100.0 * cleanCount / activeCount))
            : null;

        return new InstituteContestDto(
            contest.Id,
            contest.Slug,
            contest.Code,
            contest.Title,
            contest.Subtitle,
            contest.SeriesName,
            contest.Guidelines,
            contest.Category,
            categoryLabel,
            contest.CompetencyTier,
            contest.Scope,
            contest.Domains,
            contest.Environments,
            cohortName,
            batchDetail,
            cohorts,
            enrolledCount,
            ActiveCount: activeCount,
            ProblemsCount: problems.Count,
            TotalPoints: problems.Sum(p => p.Points),
            DurationMinutes: contest.DurationMinutes,
            ScheduleSummary: scheduleSummary,
            StartIso: contest.StartAtUtc.ToString("O"),
            EndIso: contest.EndAtUtc?.ToString("O"),
            FlexibleStartWindow: contest.FlexibleStartWindow,
            SessionType: contest.SessionType,
            GracePeriodEnabled: contest.GracePeriodEnabled,
            Status: effectiveStatus,
            ProctoringPreset: proctoringPreset,
            IntegrityPercent: integrityPercent,
            FlaggedCount: flaggedCount,
            SubmissionsCount: submissionsCount,
            AcceptanceRate: acceptanceRate,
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
            Problems: problems,
            UniversityId: contest.UniversityId);
    }
}
