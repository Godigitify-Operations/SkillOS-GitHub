using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Services.JudgeBox;
using SkillOS.Domain.Events;
using SkillOS.Persistance;

namespace SkillOS.Api.EventHandlers;

/// <summary>
/// Evaluates a queued contest submission against server-owned test cases via SkillOS.JudgeBox
/// and updates participant leaderboard standings.
/// </summary>
public sealed class ContestSubmissionQueuedEventHandler : INotificationHandler<ContestSubmissionQueuedEvent>
{
    private readonly ApplicationDbContext _db;
    private readonly IJudgeBoxClient _judgeBox;
    private readonly ILogger<ContestSubmissionQueuedEventHandler> _logger;

    public ContestSubmissionQueuedEventHandler(
        ApplicationDbContext db,
        IJudgeBoxClient judgeBox,
        ILogger<ContestSubmissionQueuedEventHandler> logger)
    {
        _db = db;
        _judgeBox = judgeBox;
        _logger = logger;
    }

    public async Task Handle(ContestSubmissionQueuedEvent notification, CancellationToken cancellationToken)
    {
        var submission = await _db.InstituteContestSubmissions
            .FirstOrDefaultAsync(s => s.Id == notification.SubmissionId && !s.IsDeleted, cancellationToken);

        if (submission is null)
        {
            _logger.LogWarning("Queued contest submission {SubmissionId} was not found.", notification.SubmissionId);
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

        if (!_judgeBox.IsConfigured)
        {
            throw new InvalidOperationException(
                $"JudgeBox is not configured (JudgeBox:BaseUrl or JudgeBox:InternalApiKey missing). Cannot judge submission {submission.Id}.");
        }

        var contest = await _db.InstituteContests
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == submission.ContestId && !c.IsDeleted, cancellationToken);

        if (contest is null)
        {
            _logger.LogWarning("Contest {ContestId} for submission {SubmissionId} not found.", submission.ContestId, submission.Id);
            return;
        }

        var problem = await _db.InstituteContestProblems
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == submission.ProblemId && !p.IsDeleted, cancellationToken);

        if (problem is null)
        {
            _logger.LogWarning("Problem {ProblemId} for submission {SubmissionId} not found.", submission.ProblemId, submission.Id);
            return;
        }

        var testCases = await _db.InstituteContestProblemTestCases
            .AsNoTracking()
            .Where(tc => tc.ProblemId == problem.Id && !tc.IsDeleted)
            .OrderBy(tc => tc.OrderIndex)
            .ToListAsync(cancellationToken);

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
            SourceCode: submission.SourceCode,
            SetupSql: problem.SetupSql,
            TestCases: testCases.Select(tc => new JudgeBoxTestCaseInput(
                TestCaseId: tc.Id.ToString(),
                Input: tc.Input,
                ExpectedOutput: tc.ExpectedOutput,
                PointsWeight: Math.Max(0, tc.PointsWeight),
                IsHidden: tc.IsHidden)).ToList());

        var result = await _judgeBox.EvaluateAsync(judgeRequest, cancellationToken);

        // Authoritative server-side score calculation respecting contest ScoringStyle and capped to problem.Points.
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

        submission.Verdict = submissionVerdict;
        submission.Score = authoritativeScore;
        submission.RuntimeMs = result.MaxRuntimeMs;

        await _db.SaveChangesAsync(cancellationToken);

        var participant = await _db.InstituteContestParticipants
            .FirstOrDefaultAsync(p => p.Id == submission.ParticipantId && !p.IsDeleted, cancellationToken);

        if (participant is not null)
        {
            await ContestStandingsHelper.RecalculateParticipantStandingsAsync(
                _db.InstituteContestSubmissions,
                contest,
                participant,
                cancellationToken);
            await _db.SaveChangesAsync(cancellationToken);
        }

        _logger.LogInformation(
            "Judged contest submission {SubmissionId}: Verdict={Verdict}, Score={Score}/{MaxPoints}, RuntimeMs={RuntimeMs}",
            submission.Id,
            submission.Verdict,
            submission.Score,
            problem.Points,
            submission.RuntimeMs);
    }
}
