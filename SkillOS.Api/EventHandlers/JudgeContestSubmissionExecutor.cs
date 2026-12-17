using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Background.Executor.Interface;
using SkillOS.Persistance;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.EventHandlers;

/// <summary>
/// Evaluates a queued contest submission against server-owned test cases via SkillOS.JudgeBox
/// and updates participant leaderboard standings with optimistic concurrency retries.
/// </summary>
public sealed class JudgeContestSubmissionExecutor : IExecutor
{
    private readonly ApplicationDbContext _db;
    private readonly IJudgeBoxClient _judgeBox;
    private readonly ILogger<JudgeContestSubmissionExecutor> _logger;

    public JudgeContestSubmissionExecutor(
        ApplicationDbContext db,
        IJudgeBoxClient judgeBox,
        ILogger<JudgeContestSubmissionExecutor> logger)
    {
        _db = db;
        _judgeBox = judgeBox;
        _logger = logger;
    }

    public async Task Execute(Dictionary<string, object> data)
    {
        if (data is null
            || !data.TryGetValue("SubmissionId", out var rawId)
            || !Guid.TryParse(rawId?.ToString(), out var submissionId))
        {
            _logger.LogWarning("JudgeContestSubmission job called without a valid SubmissionId.");
            return;
        }

        var submission = await _db.InstituteContestSubmissions
            .IgnoreQueryFilters([ApplicationDbContext.SoftDeleteQueryFilter])
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == submissionId);

        if (submission is null)
        {
            _logger.LogWarning("Queued contest submission {SubmissionId} was not found; skipping.", submissionId);
            return;
        }

        if (submission.IsDeleted)
        {
            _logger.LogDebug("Queued contest submission {SubmissionId} was deleted; skipping.", submissionId);
            return;
        }

        // Idempotency guard: only judge submissions that are still Pending.
        if (!string.Equals(submission.Verdict, "Pending", StringComparison.OrdinalIgnoreCase))
        {
            _logger.LogDebug(
                "Contest submission {SubmissionId} already has verdict '{Verdict}'; skipping.",
                submission.Id,
                submission.Verdict);
            return;
        }

        if (!_judgeBox.IsContestAutoJudgingEnabled)
        {
            _logger.LogWarning(
                "Contest auto-judging is disabled or JudgeBox is not configured; submission {SubmissionId} remains Pending.",
                submission.Id);
            return;
        }

        var contest = await _db.InstituteContests
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == submission.ContestId && !c.IsDeleted);

        if (contest is null)
        {
            _logger.LogWarning("Contest {ContestId} for submission {SubmissionId} not found.", submission.ContestId, submission.Id);
            return;
        }

        var problem = await _db.InstituteContestProblems
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == submission.ProblemId && !p.IsDeleted);

        if (problem is null)
        {
            _logger.LogWarning("Problem {ProblemId} for submission {SubmissionId} not found.", submission.ProblemId, submission.Id);
            return;
        }

        var testCases = await _db.InstituteContestProblemTestCases
            .AsNoTracking()
            .Where(tc => tc.ProblemId == problem.Id && !tc.IsDeleted)
            .OrderBy(tc => tc.OrderIndex)
            .ToListAsync();

        if (testCases.Count == 0)
        {
            _logger.LogWarning(
                "Problem {ProblemId} has no server-side test cases; submission {SubmissionId} remains Pending.",
                problem.Id,
                submission.Id);
            return;
        }

        var judgeRequest = new JudgeBoxEvaluateRequest(
            Language: submission.Language,
            SourceCode: ContestStarterTemplates.ComposeSource(
                problem.RunnerTemplateOverrides, submission.Language, submission.SourceCode, problem.FunctionSignature),
            TestCases: testCases.Select(tc => new JudgeBoxTestCaseInput(
                TestCaseId: tc.Id.ToString(),
                Input: tc.Input,
                ExpectedOutput: tc.ExpectedOutput,
                PointsWeight: Math.Max(0, tc.PointsWeight),
                IsHidden: tc.IsHidden)).ToList(),
            SetupSql: problem.SetupSql);

        var result = await _judgeBox.EvaluateAsync(judgeRequest, JudgeBoxCaller.Contest);

        // Never persist an upstream Internal Error as a final verdict; throw so Hangfire retries while Pending.
        if (string.Equals(result.Verdict, "Internal Error", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                $"JudgeBox returned Internal Error for contest submission {submission.Id}.");
        }

        var scaledScore = result.MaxScore > 0
            ? (int)Math.Round((double)problem.Points * result.Score / result.MaxScore, MidpointRounding.AwayFromZero)
            : 0;

        var submissionVerdict = result.Verdict;
        if (contest.PartialCreditEvaluation
            && !string.Equals(contest.ScoringStyle, "passfail", StringComparison.OrdinalIgnoreCase)
            && result.Score > 0
            && result.Score < result.MaxScore
            && !string.Equals(result.Verdict, "Accepted", StringComparison.OrdinalIgnoreCase))
        {
            submissionVerdict = "Partial";
        }

        var authoritativeScore = ContestStatusRules.ComputeSubmissionScore(
            contest.ScoringStyle,
            submissionVerdict,
            scaledScore,
            Math.Max(0, problem.Points));

        var testResultsJson = result.Results.Count > 0
            ? JsonSerializer.Serialize(new { AutoScore = authoritativeScore, Results = result.Results.Select(r => new
            {
                r.TestCaseId,
                r.Passed,
                r.Verdict,
                r.RuntimeMs,
                r.ActualOutput,
                r.ErrorOutput,
                r.IsHidden,
            }) })
            : null;
        var runtimeMs = Math.Max(0, result.MaxRuntimeMs);

        // The evaluation call happens outside a transaction. Persist its result and the
        // participant standings together so a retry can never observe a final verdict
        // with stale leaderboard totals.
        await using var tx = await _db.Database.BeginTransactionAsync();
        var completedAtUtc = DateTime.UtcNow;
        var transitioned = await _db.InstituteContestSubmissions
            .Where(s => s.Id == submission.Id && !s.IsDeleted && s.Verdict.ToLower() == "pending")
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.Verdict, submissionVerdict)
                .SetProperty(s => s.Score, authoritativeScore)
                .SetProperty(s => s.RuntimeMs, runtimeMs)
                .SetProperty(s => s.TestResultsJson, testResultsJson)
                .SetProperty(s => s.UpdatedAt, completedAtUtc));

        if (transitioned == 0)
        {
            await tx.RollbackAsync();
            _logger.LogDebug(
                "Contest submission {SubmissionId} was finalized by another evaluator; skipping duplicate result.",
                submission.Id);
            return;
        }

        var participantQuery = _db.InstituteContestParticipants
            .Where(p => p.Id == submission.ParticipantId && !p.IsDeleted);
        // Acquire the participant row before reading its submissions. Concurrent judges
        // for different problems now recalculate standings serially for this participant.
        var participantExists = await participantQuery.ExecuteUpdateAsync(
            setters => setters.SetProperty(p => p.TotalScore, p => p.TotalScore));
        if (participantExists == 0)
        {
            _logger.LogWarning(
                "Participant {ParticipantId} for contest submission {SubmissionId} was not found or was deleted; skipping standings recalculation.",
                submission.ParticipantId,
                submission.Id);
            await tx.CommitAsync();
            return;
        }

        var participant = await participantQuery.FirstAsync();
        await ContestStandingsHelper.RecalculateParticipantStandingsAsync(
            _db.InstituteContestSubmissions,
            contest,
            participant,
            CancellationToken.None);
        participant.UpdatedAt = completedAtUtc;

        try
        {
            await _db.SaveChangesAsync();
            await tx.CommitAsync();
        }
        catch (DbUpdateConcurrencyException ex)
        {
            await tx.RollbackAsync();
            _logger.LogWarning(ex,
                "Could not update standings for participant {ParticipantId}; the judge job will retry.",
                submission.ParticipantId);
            throw;
        }

        _logger.LogInformation(
            "Judged contest submission {SubmissionId}: Verdict={Verdict}, Score={Score}/{MaxPoints}, RuntimeMs={RuntimeMs}",
            submission.Id,
            submissionVerdict,
            authoritativeScore,
            problem.Points,
            runtimeMs);
    }
}
