using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Shared.Sanitizer;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContestBySlug;

public sealed class GetLearnerContestBySlugHandler
    : IRequestHandler<GetLearnerContestBySlugQuery, ErrorOr<LearnerContestDetailDto>>
{
    private readonly IInstituteContestRepository _contests;
    private readonly ILearnerRepository _learners;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetLearnerContestBySlugHandler(
        IInstituteContestRepository contests,
        ILearnerRepository learners,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _contests = contests;
        _learners = learners;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<LearnerContestDetailDto>> Handle(
        GetLearnerContestBySlugQuery request,
        CancellationToken cancellationToken)
    {
        var slug = request.Slug.Trim();
        if (string.IsNullOrWhiteSpace(slug))
        {
            return Error.NotFound(
                ErrorCodes.Contest.NotFound,
                _localizer["Contest not found."]);
        }

        var userId = _userContext.UserId;
        var learner = userId == Guid.Empty
            ? null
            : await _learners.Get()
                .AsNoTracking()
                .FirstOrDefaultAsync(l => l.UserId == userId && !l.IsDeleted, cancellationToken);

        var universityId = learner?.UniversityId;
        var cohortId = learner?.CohortId;

        var contest = await _contests.Get()
            .AsNoTracking()
            .AsSplitQuery()
            .Include(c => c.Problems)
                .ThenInclude(p => p.TestCases)
            .Include(c => c.Cohorts)
            .Include(c => c.Participants)
            .Include(c => c.Submissions)
            .Where(c => !c.IsDeleted
                     && c.Status != "draft"
                     && (request.ContestId.HasValue ? c.Id == request.ContestId.Value : c.Slug == slug)
                     && (c.Scope == "public"
                         || (userId != Guid.Empty && c.Participants.Any(p => p.UserId == userId && !p.IsDeleted))
                         || (universityId.HasValue
                             && c.UniversityId == universityId.Value
                             && (!c.Cohorts.Any(cc => !cc.IsDeleted)
                                 || (cohortId.HasValue && c.Cohorts.Any(cc => !cc.IsDeleted && cc.CohortId == cohortId.Value))))))
            .OrderBy(c => universityId.HasValue && c.UniversityId == universityId.Value ? 0 : 1)
            .ThenByDescending(c => c.StartAtUtc)
            .ThenBy(c => c.Id)
            .FirstOrDefaultAsync(cancellationToken);

        if (contest is null)
        {
            return Error.NotFound(
                ErrorCodes.Contest.NotFound,
                _localizer["Contest not found."]);
        }

        var activeProblems = contest.Problems
            .Where(p => !p.IsDeleted)
            .OrderBy(p => p.DisplayOrder)
            .ThenBy(p => p.Code, StringComparer.OrdinalIgnoreCase)
            .ToList();

        var totalPoints = activeProblems.Sum(p => p.Points);
        var syllabusSections = BuildSyllabusSections(activeProblems, contest.Domains);

        var effectiveStatus = ContestStatusRules.ResolveEffectiveStatus(contest, DateTime.UtcNow);
        var status = NormalizeLearnerStatus(effectiveStatus);
        var currentParticipant = userId != Guid.Empty
            ? contest.Participants.FirstOrDefault(p => p.UserId == userId && !p.IsDeleted)
            : null;
        var isJoined = currentParticipant is not null;
        var hasSubmitted = currentParticipant?.CompletedAtUtc.HasValue == true;
        var drafts = currentParticipant is not null
            ? ContestAutoSubmitHelper.DeserializeDrafts(currentParticipant.DraftsJson)
            : null;
        var isTestCancelled = currentParticipant is not null
            && currentParticipant.State == SkillOS.Domain.InstituteContests.ContestParticipantState.Cancelled;
        var cancellationReason = isTestCancelled
            ? (currentParticipant!.CancellationReason ?? currentParticipant.IntegrityNote)
            : null;
        LearnerContestScoreSummaryDto? myScore = null;
        if (currentParticipant is not null)
        {
            var mySubs = contest.Submissions
                .Where(s => !s.IsDeleted && s.ParticipantId == currentParticipant.Id)
                .ToList();
            var solvedCount = mySubs
                .Where(s => s.Verdict == "Accepted")
                .Select(s => s.ProblemId)
                .Distinct()
                .Count();
            var subTotal = mySubs.Count;
            var subAccepted = mySubs.Count(s => s.Verdict == "Accepted");
            var accuracyPercent = subTotal > 0
                ? (int)Math.Round((double)subAccepted / subTotal * 100)
                : (activeProblems.Count > 0
                    ? Math.Min(100, (int)Math.Round((double)solvedCount / activeProblems.Count * 100))
                    : 0);
            var participantStatus = hasSubmitted || status == "completed"
                ? "completed"
                : status;

            myScore = new LearnerContestScoreSummaryDto(
                ParticipantId: currentParticipant.Id,
                CandidateName: currentParticipant.StudentNameSnapshot,
                RollNumber: currentParticipant.RollNumberSnapshot,
                ScorePoints: currentParticipant.TotalScore,
                SolvedCount: solvedCount,
                AccuracyPercent: accuracyPercent,
                Status: participantStatus);
        }
        var graceMinutes = ContestStatusRules.GetGraceMinutes(contest.GracePeriodEnabled);
        var outerEndUtc = contest.EndAtUtc ?? contest.StartAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes);
        var personalDeadlineUtc = contest.FlexibleStartWindow && currentParticipant is not null
            ? (currentParticipant.JoinedAtUtc.AddMinutes(contest.DurationMinutes + graceMinutes) is var pEnd && pEnd < outerEndUtc
                ? pEnd
                : outerEndUtc)
            : outerEndUtc;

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

        var proctoringTags = new List<string>();
        if (contest.FullScreenEnforcement) proctoringTags.Add("Fullscreen");
        if (contest.TabSwitchMonitor) proctoringTags.Add("Tab Lock");
        if (contest.ClipboardLock) proctoringTags.Add("Clipboard Lock");
        if (contest.AiPlagiarismScan) proctoringTags.Add("Plagiarism Scan");

        var proctoringPreset = proctoringTags.Count > 0
            ? string.Join(" + ", proctoringTags)
            : "Standard Proctoring";

        return new LearnerContestDetailDto(
            Id: contest.Id,
            Slug: contest.Slug,
            Code: contest.Code,
            Title: contest.Title,
            Subtitle: contest.Subtitle,
            SeriesName: contest.SeriesName,
            Guidelines: contest.Guidelines,
            Category: contest.Category,
            CategoryLabel: categoryLabel,
            CompetencyTier: string.IsNullOrWhiteSpace(contest.CompetencyTier) ? "Intermediate" : contest.CompetencyTier,
            Scope: contest.Scope,
            Status: status,
            DurationMinutes: contest.DurationMinutes,
            ProblemsCount: activeProblems.Count,
            TotalPoints: totalPoints,
            ParticipantsCount: contest.Participants.Count(p => !p.IsDeleted),
            StartIso: contest.StartAtUtc.ToString("O", CultureInfo.InvariantCulture),
            EndIso: contest.EndAtUtc?.ToString("O", CultureInfo.InvariantCulture),
            Languages: contest.Languages,
            Domains: contest.Domains,
            SyllabusSections: syllabusSections,
            IsJoined: isJoined,
            AutoIssueCertificate: contest.AutoIssueCertificate,
            CompletionBenchmark: contest.CompletionBenchmark,
            TabSwitchLimit: contest.TabSwitchLimit,
            FullScreenEnforcement: contest.FullScreenEnforcement,
            DisableClipboard: contest.ClipboardLock,
            ProctoringPreset: proctoringPreset,
            FlexibleStartWindow: contest.FlexibleStartWindow,
            GracePeriodEnabled: contest.GracePeriodEnabled,
            Problems: activeProblems.Select(p => new LearnerContestProblemDto(
                p.Id,
                p.Code,
                p.Title,
                string.IsNullOrWhiteSpace(p.Description) ? null : HtmlContentSanitizer.Sanitize(p.Description),
                p.Difficulty,
                p.Points,
                p.TestCasesCount,
                p.HiddenCasesCount,
                p.Tags,
                p.TestCases
                    .Where(tc => !tc.IsDeleted && !tc.IsHidden)
                    .OrderBy(tc => tc.OrderIndex)
                    .Select(tc => new LearnerContestSampleTestCaseDto(
                        tc.Id,
                        tc.Title,
                        tc.Input,
                        tc.ExpectedOutput,
                        tc.PointsWeight))
                    .ToList(),
                ContestStarterTemplates.ResolveForProblem(
                    contest.Languages,
                    p.Code,
                    p.Title,
                    contest.Category,
                    p.FunctionSignature))).ToList(),
            HasSubmitted: hasSubmitted,
            IsTestCancelled: isTestCancelled,
            CancellationReason: cancellationReason,
            PersonalDeadlineIso: personalDeadlineUtc.ToString("O", CultureInfo.InvariantCulture),
            Drafts: drafts is { Count: > 0 } ? drafts : null,
            MyScore: myScore,
            Phase: effectiveStatus,
            RegistrationOpen: ContestStatusRules.IsRegistrationOpen(effectiveStatus),
            StudentStatus: ContestStatusRules.ResolveStudentStatus(isJoined, hasSubmitted, isTestCancelled),
            StudentAction: ContestStatusRules.ResolveStudentAction(
                effectiveStatus,
                ContestStatusRules.IsRegistrationOpen(effectiveStatus),
                ContestStatusRules.ResolveStudentStatus(isJoined, hasSubmitted, isTestCancelled)));
    }

    private static string NormalizeLearnerStatus(string status)
    {
        if (string.Equals(status, "live", StringComparison.OrdinalIgnoreCase)) return "ongoing";
        if (string.Equals(status, "upcoming", StringComparison.OrdinalIgnoreCase)) return "upcoming";
        return "completed";
    }

    private static IReadOnlyList<LearnerContestSyllabusSectionDto> BuildSyllabusSections(
        IReadOnlyList<SkillOS.Domain.InstituteContests.InstituteContestProblem> problems,
        IReadOnlyList<string> domains)
    {
        if (problems.Count == 0)
        {
            return domains
                .Where(d => !string.IsNullOrWhiteSpace(d))
                .Select(d => new LearnerContestSyllabusSectionDto(
                    Title: d,
                    Subtitle: "Hands-on Coding Problems",
                    ProblemsCount: 0,
                    Points: 0))
                .ToList();
        }

        var grouped = problems
            .GroupBy(p => p.Tags.FirstOrDefault(t => !string.IsNullOrWhiteSpace(t)) ?? "Core Problem Solving", StringComparer.OrdinalIgnoreCase)
            .Select(g => new LearnerContestSyllabusSectionDto(
                Title: g.Key,
                Subtitle: g.Count() == 1 ? "1 Hands-on Coding Problem" : $"{g.Count()} Hands-on Coding Problems",
                ProblemsCount: g.Count(),
                Points: g.Sum(p => p.Points)))
            .ToList();

        return grouped;
    }
}
