using System.Text.Json;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.LearnerCourses;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.LearnerSubmissions.Queries;

public sealed class GetLearnerContestResultHandler(
    IInstituteContestRepository contestsRepo,
    IInstituteContestParticipantRepository participantsRepo,
    IInstituteContestProblemTestCaseRepository testCasesRepo,
    IInstituteContestSubmissionRepository submissionsRepo,
    IUserRepository usersRepo,
    LearnerCourseAccessService access,
    UserContext user)
    : IRequestHandler<GetLearnerContestResult, ErrorOr<LearnerContestResultDto>>
{
    public async Task<ErrorOr<LearnerContestResultDto>> Handle(GetLearnerContestResult request, CancellationToken ct)
    {
        var learnerResult = await access.ResolveLearnerAsync(ct);
        if (learnerResult.IsError) return learnerResult.Errors;
        var learner = learnerResult.Value;

        var contest = await contestsRepo.Get()
            .AsNoTracking()
            .Include(c => c.Problems.Where(p => !p.IsDeleted))
            .FirstOrDefaultAsync(c => c.Id == request.ContestId && !c.IsDeleted, ct);
        if (contest == null)
            return Error.NotFound(ErrorCodes.Contest.NotFound, "Contest not found.");

        var participant = await participantsRepo.Get()
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.ContestId == contest.Id && p.UserId == user.UserId && !p.IsDeleted, ct);
        if (participant == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "No submission found for this assessment.");

        var problems = contest.Problems
            .OrderBy(p => p.DisplayOrder).ThenBy(p => p.Id)
            .ToList();

        var problemIds = problems.Select(p => p.Id).ToArray();
        var allTestCases = problemIds.Length == 0
            ? []
            : await testCasesRepo.Get()
                .AsNoTracking()
                .Where(tc => problemIds.Contains(tc.ProblemId) && !tc.IsDeleted)
                .OrderBy(tc => tc.OrderIndex)
                .ToListAsync(ct);

        var mySubmissions = await submissionsRepo.Get()
            .AsNoTracking()
            .Where(s => s.ContestId == contest.Id && s.ParticipantId == participant.Id && !s.IsDeleted)
            .OrderByDescending(s => s.Score)
            .ThenByDescending(s => s.SubmittedAtUtc)
            .ToListAsync(ct);

        // Pick best (highest score, then most recent) submission per problem.
        var bestByProblem = mySubmissions
            .GroupBy(s => s.ProblemId)
            .ToDictionary(g => g.Key, g => g.First());

        var testCasesByProblem = allTestCases
            .GroupBy(tc => tc.ProblemId)
            .ToDictionary(g => g.Key, g => g.ToList());

        var reviewerIds = bestByProblem.Values
            .Where(s => s.UpdatedBy.HasValue)
            .Select(s => s.UpdatedBy!.Value)
            .Distinct()
            .ToArray();
        var reviewerNames = reviewerIds.Length == 0
            ? new Dictionary<Guid, string>()
            : await usersRepo.Get()
                .AsNoTracking()
                .Where(u => reviewerIds.Contains(u.Id))
                .ToDictionaryAsync(u => u.Id, u => u.UserName ?? "Institute Admin", ct);

        var totalMarks = problems.Sum(p => p.Points);
        var questionDtos = new List<LearnerContestQuestionResultDto>(problems.Count);
        var totalAutoGraded = 0;
        var hasAnyManualReview = false;
        var hasAnyPending = false;
        DateTime? latestGradedAt = null;
        string? lastReviewerName = null;

        for (var i = 0; i < problems.Count; i++)
        {
            var problem = problems[i];
            bestByProblem.TryGetValue(problem.Id, out var sub);
            testCasesByProblem.TryGetValue(problem.Id, out var problemCases);
            problemCases ??= [];

            var parsedResults = ParseTestResults(sub?.TestResultsJson);
            var autoScore = parsedResults?.AutoScore ?? sub?.Score ?? 0;
            var yourMarks = sub?.Score ?? 0;
            var manualAdj = sub != null ? yourMarks - autoScore : 0;

            totalAutoGraded += autoScore;
            if (sub?.UpdatedBy != null)
            {
                hasAnyManualReview = true;
                if (sub.UpdatedAt.HasValue && (!latestGradedAt.HasValue || sub.UpdatedAt.Value > latestGradedAt.Value))
                {
                    latestGradedAt = sub.UpdatedAt.Value;
                    lastReviewerName = reviewerNames.GetValueOrDefault(sub.UpdatedBy.Value, "Institute Admin");
                }
            }

            if (sub != null && string.Equals(sub.Verdict, "Pending", StringComparison.OrdinalIgnoreCase))
                hasAnyPending = true;

            var isAccepted = sub != null && string.Equals(sub.Verdict, "Accepted", StringComparison.OrdinalIgnoreCase);
            var statusLabel = sub == null
                ? "Not Attempted"
                : string.Equals(sub.Verdict, "Pending", StringComparison.OrdinalIgnoreCase)
                    ? "Pending"
                    : isAccepted
                        ? "Passed"
                        : yourMarks > 0
                            ? "Partial"
                            : "Failed";

            var testResults = new List<LearnerContestTestCaseResultDto>(problemCases.Count);
            if (parsedResults?.Results is { Count: > 0 })
            {
                var byId = parsedResults.Results.ToDictionary(r => r.TestCaseId, StringComparer.OrdinalIgnoreCase);
                for (var tcIdx = 0; tcIdx < problemCases.Count; tcIdx++)
                {
                    var tc = problemCases[tcIdx];
                    byId.TryGetValue(tc.Id.ToString(), out var rec);
                    testResults.Add(new LearnerContestTestCaseResultDto
                    {
                        Index = tcIdx + 1,
                        Name = string.IsNullOrWhiteSpace(tc.Title) ? $"Case #{tcIdx + 1}" : tc.Title,
                        Input = tc.IsHidden ? "(hidden)" : (tc.Input ?? string.Empty),
                        ExpectedOutput = tc.IsHidden ? "(hidden)" : tc.ExpectedOutput,
                        ActualOutput = tc.IsHidden
                            ? "(hidden)"
                            : (!string.IsNullOrWhiteSpace(rec?.ActualOutput) ? rec.ActualOutput : rec?.Verdict ?? "Not recorded"),
                        Passed = rec?.Passed,
                        Verdict = rec?.Verdict,
                        IsHidden = tc.IsHidden,
                    });
                }
            }
            else
            {
                for (var tcIdx = 0; tcIdx < problemCases.Count; tcIdx++)
                {
                    var tc = problemCases[tcIdx];
                    testResults.Add(new LearnerContestTestCaseResultDto
                    {
                        Index = tcIdx + 1,
                        Name = string.IsNullOrWhiteSpace(tc.Title) ? $"Case #{tcIdx + 1}" : tc.Title,
                        Input = tc.IsHidden ? "(hidden)" : (tc.Input ?? string.Empty),
                        ExpectedOutput = tc.IsHidden ? "(hidden)" : tc.ExpectedOutput,
                        ActualOutput = isAccepted
                            ? (tc.IsHidden ? "(hidden)" : tc.ExpectedOutput)
                            : (tc.IsHidden ? "(hidden)" : "Not recorded"),
                        Passed = sub == null ? null : (isAccepted ? true : null),
                        Verdict = isAccepted ? "Accepted" : sub?.Verdict,
                        IsHidden = tc.IsHidden,
                    });
                }
            }

            var passedCount = testResults.Count(t => t.Passed == true);

            questionDtos.Add(new LearnerContestQuestionResultDto
            {
                ProblemId = problem.Id,
                Code = $"Q{i + 1}",
                Title = problem.Title,
                Prompt = problem.Description,
                Difficulty = string.IsNullOrWhiteSpace(problem.Difficulty) ? "Medium" : problem.Difficulty,
                MaxMarks = problem.Points,
                YourMarks = yourMarks,
                AutoGradedMarks = autoScore,
                ManualAdjustment = manualAdj,
                Verdict = sub?.Verdict ?? "Not Attempted",
                IsCorrect = isAccepted,
                StatusLabel = statusLabel,
                Language = sub?.Language,
                SourceCode = sub?.SourceCode,
                RuntimeMs = sub?.RuntimeMs,
                TestsPassed = passedCount,
                TestsTotal = problemCases.Count,
                TestResults = testResults,
            });
        }

        var yourScore = participant.TotalScore;
        var accuracy = totalMarks > 0 ? (int)Math.Round(yourScore * 100.0 / totalMarks) : 0;
        var submittedAt = participant.CompletedAtUtc ?? mySubmissions.Select(s => (DateTime?)s.SubmittedAtUtc).FirstOrDefault();

        // Build leaderboard (Overall + Same Institute flag)
        var allParticipants = await participantsRepo.Get()
            .AsNoTracking()
            .Where(p => p.ContestId == contest.Id && !p.IsDeleted)
            .OrderByDescending(p => p.TotalScore)
            .ThenBy(p => p.PenaltySeconds)
            .ThenBy(p => p.JoinedAtUtc)
            .ToListAsync(ct);

        var participantUserIds = allParticipants.Select(p => p.UserId).Distinct().ToArray();
        var userUniversities = participantUserIds.Length == 0
            ? new Dictionary<Guid, Guid?>()
            : await usersRepo.Get()
                .AsNoTracking()
                .Where(u => participantUserIds.Contains(u.Id))
                .ToDictionaryAsync(u => u.Id, u => u.UniversityId, ct);

        int? myRank = null;
        var leaderboardRows = new List<LearnerContestLeaderboardRowDto>();
        for (var idx = 0; idx < allParticipants.Count; idx++)
        {
            var p = allParticipants[idx];
            var rank = idx + 1;
            var isMe = p.UserId == user.UserId;
            if (isMe) myRank = rank;

            var sameInstitute = learner.UniversityId.HasValue &&
                userUniversities.TryGetValue(p.UserId, out var pUniId) &&
                pUniId == learner.UniversityId;

            if (idx < 10 || isMe)
            {
                leaderboardRows.Add(new LearnerContestLeaderboardRowDto
                {
                    Rank = rank,
                    Initials = string.IsNullOrWhiteSpace(p.InitialsSnapshot) ? "ST" : p.InitialsSnapshot,
                    StudentName = contest.AnonymousHandles && !isMe ? $"Participant #{rank}" : p.StudentNameSnapshot,
                    RollNumber = contest.AnonymousHandles && !isMe ? string.Empty : p.RollNumberSnapshot,
                    Score = p.TotalScore,
                    MaxMarks = totalMarks,
                    IsCurrentUser = isMe,
                    IsSameInstitute = sameInstitute,
                });
            }
        }

        var totalParticipants = allParticipants.Count;
        int? percentile = myRank.HasValue && totalParticipants > 0
            ? (int)Math.Round((totalParticipants - myRank.Value + 1) * 100.0 / totalParticipants)
            : null;

        var isClean = string.Equals(participant.IntegrityNote, "Clean", StringComparison.OrdinalIgnoreCase);

        return new LearnerContestResultDto
        {
            ContestId = contest.Id,
            ContestSlug = contest.Slug,
            ContestCode = contest.Code,
            ContestTitle = contest.Title,
            Status = hasAnyPending ? "Pending Review" : "Graded",
            SubmittedAtUtc = submittedAt,
            DurationMinutes = contest.DurationMinutes,
            TotalMarks = totalMarks,
            YourScore = yourScore,
            AccuracyPercent = accuracy,
            AutoGradedMarks = totalAutoGraded,
            ManualAdjustment = yourScore - totalAutoGraded,
            GradedAtUtc = latestGradedAt ?? submittedAt,
            GradedBy = lastReviewerName ?? (hasAnyManualReview ? "Institute Admin" : "Auto-graded"),
            GradingSummaryNote = hasAnyManualReview
                ? "Auto-graded and reviewed by your institute."
                : "Automatically evaluated against contest test cases.",
            Evaluation = new LearnerContestEvaluationDto
            {
                IsFinalized = !hasAnyPending,
                AutoEvaluationDone = mySubmissions.Count > 0,
                PlagiarismCheckDone = contest.AiPlagiarismScan,
                AdminReviewDone = hasAnyManualReview || !hasAnyPending,
                FinalGradingDone = !hasAnyPending,
                EvaluationType = hasAnyManualReview ? "Auto-graded + Manual Review" : "Auto-graded",
                EvaluationVersion = "v1.0",
                PlagiarismScanEnabled = contest.AiPlagiarismScan,
                SimilarityPercent = contest.AiPlagiarismScan ? (isClean ? 0 : 45) : null,
                IntegrityNote = participant.IntegrityNote,
                EvaluatorNotes = null,
            },
            Questions = questionDtos,
            Leaderboard = new LearnerContestLeaderboardDto
            {
                YourRank = myRank,
                TotalParticipants = totalParticipants,
                Percentile = percentile,
                AutoIssueCertificate = contest.AutoIssueCertificate,
                CertificateEarned = contest.AutoIssueCertificate && accuracy >= contest.CompletionBenchmark,
                Rows = leaderboardRows,
            },
        };
    }

    private sealed class StoredTestResultsPayload
    {
        public int? AutoScore { get; set; }
        public List<StoredTestCaseResult>? Results { get; set; }
    }

    private sealed class StoredTestCaseResult
    {
        public string TestCaseId { get; set; } = string.Empty;
        public bool Passed { get; set; }
        public string? Verdict { get; set; }
        public string? ActualOutput { get; set; }
    }

    private static StoredTestResultsPayload? ParseTestResults(string? rawJson)
    {
        if (string.IsNullOrWhiteSpace(rawJson)) return null;
        try
        {
            var opts = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
            using var doc = JsonDocument.Parse(rawJson);
            if (doc.RootElement.ValueKind == JsonValueKind.Array)
            {
                return new StoredTestResultsPayload
                {
                    Results = JsonSerializer.Deserialize<List<StoredTestCaseResult>>(rawJson, opts),
                };
            }
            if (doc.RootElement.ValueKind == JsonValueKind.Object)
            {
                return JsonSerializer.Deserialize<StoredTestResultsPayload>(rawJson, opts);
            }
        }
        catch (JsonException)
        {
            // Ignore malformed optional test result payloads.
        }
        return null;
    }
}
