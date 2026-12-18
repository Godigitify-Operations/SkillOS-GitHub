using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Features.InstituteSubmissions.Queries;
using SkillOS.Api.Features.InstituteSubmissions;
using SkillOS.Domain.Audit;
using SkillOS.Domain.Common;
using SkillOS.Domain.Events;
using SkillOS.Persistance;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteSubmissions.Sources.Contest;

public interface IContestSubmissionReviewSource
{
    Task<ErrorOr<InstituteSubmissionDetailDto>> GradeAsync(GradeSubmissionCommand request, CancellationToken ct);
}

public sealed class ContestSubmissionReviewSource(
    IUserRepository users,
    IInstituteContestSubmissionRepository submissions,
    ApplicationDbContext db,
    UserContext user,
    IMediator mediator,
    IStringLocalizer localizer,
    ILogger<ContestSubmissionReviewSource> logger)
    : IContestSubmissionReviewSource
{
    public async Task<ErrorOr<InstituteSubmissionDetailDto>> GradeAsync(GradeSubmissionCommand request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeContestSubmissionsAsync(users, submissions, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, localizer[ErrorCodes.User.Forbidden]);

        if (!string.IsNullOrWhiteSpace(request.FeedbackText))
        {
            return Error.Validation(
                ErrorCodes.Submission.ContestFeedbackNotSupported,
                localizer[ErrorCodes.Submission.ContestFeedbackNotSupported]);
        }

        var submission = await submissions.Get()
            .AsNoTracking()
            .Include(x => x.Problem)
            .Include(x => x.Contest)
            .FirstOrDefaultAsync(x => x.Id == request.SubmissionId && !x.IsDeleted, ct);
        if (submission == null || !await scoped.AnyAsync(x => x.Id == request.SubmissionId, ct))
            return Error.NotFound(ErrorCodes.Submission.NotFound, localizer[ErrorCodes.Submission.NotFound]);
        if (submission.Problem == null || submission.Contest == null)
            return Error.NotFound(ErrorCodes.Contest.NotFound, localizer[ErrorCodes.Contest.NotFound]);

        if (!long.TryParse(request.ExpectedVersion, out var expectedVersion) ||
            expectedVersion != (submission.UpdatedAt ?? submission.CreatedAt).Ticks)
        {
            return Error.Conflict(ErrorCodes.Submission.Changed, localizer[ErrorCodes.Submission.Changed]);
        }

        var maxPoints = submission.Problem.Points;
        if (request.Score < 0 || request.Score > maxPoints)
        {
            return Error.Validation(
                ErrorCodes.Submission.ScoreOutOfRange,
                localizer[ErrorCodes.Submission.ScoreOutOfRange, maxPoints]);
        }

        if (decimal.Truncate(request.Score) != request.Score)
        {
            return Error.Validation(
                ErrorCodes.Submission.ScoreNotWhole,
                localizer[ErrorCodes.Submission.ScoreNotWhole]);
        }

        var score = (int)request.Score;
        if (score > 0 && score < maxPoints &&
            (!submission.Contest.PartialCreditEvaluation ||
             string.Equals(submission.Contest.ScoringStyle, "passfail", StringComparison.OrdinalIgnoreCase)))
        {
            return Error.Validation(
                ErrorCodes.Submission.PartialNotAllowed,
                localizer[ErrorCodes.Submission.PartialNotAllowed]);
        }

        var updatedAt = DateTime.UtcNow;
        var expectedVersionAt = new DateTime(expectedVersion, DateTimeKind.Utc);
        var nextVerdict = score == 0 ? "Wrong Answer" : score >= maxPoints ? "Accepted" : "Partial";
        var testResultsJson = EnsureAutoScoreSnapshot(submission.TestResultsJson, submission.Score);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var updated = await db.Set<SkillOS.Domain.InstituteContests.InstituteContestSubmission>()
            .Where(x => x.Id == submission.Id && !x.IsDeleted && (x.UpdatedAt ?? x.CreatedAt) == expectedVersionAt)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(x => x.Score, score)
                .SetProperty(x => x.Verdict, nextVerdict)
                .SetProperty(x => x.TestResultsJson, testResultsJson)
                .SetProperty(x => x.UpdatedAt, updatedAt)
                .SetProperty(x => x.UpdatedBy, user.UserId), ct);
        if (updated == 0)
            return Error.Conflict(ErrorCodes.Submission.Changed, localizer[ErrorCodes.Submission.Changed]);

        var participantQuery = db.Set<SkillOS.Domain.InstituteContests.InstituteContestParticipant>()
            .Where(p => p.Id == submission.ParticipantId && !p.IsDeleted);
        // Lock the participant before recomputing standings to serialize parallel grade changes.
        var participantExists = await participantQuery.ExecuteUpdateAsync(
            setters => setters.SetProperty(p => p.TotalScore, p => p.TotalScore), ct);
        if (participantExists == 0)
        {
            logger.LogWarning(
                "Participant {ParticipantId} for contest submission {SubmissionId} was not found or was deleted; preserving grade and skipping standings recalculation.",
                submission.ParticipantId,
                submission.Id);
            await tx.CommitAsync(ct);
            return await mediator.Send(new GetInstituteSubmissionDetailQuery(request.SubmissionId, InstituteSubmissionSources.Contest), ct);
        }

        var participant = await participantQuery.FirstAsync(ct);
        await ContestStandingsHelper.RecalculateParticipantStandingsAsync(
            submissions.Get(), submission.Contest, participant, ct);
        participant.UpdatedAt = updatedAt;
        participant.UpdatedBy = user.UserId;
        participant.AddDomainEvent(new EntityUpdatedEvent(
            nameof(SkillOS.Domain.InstituteContests.InstituteContestSubmission),
            submission.Id.ToString(),
            submission.ProblemTitleSnapshot)
        {
            Changes =
            [
                new FieldChange
                {
                    Field = nameof(submission.Score),
                    OldValue = submission.Score.ToString(),
                    NewValue = score.ToString(),
                },
                new FieldChange
                {
                    Field = nameof(submission.Verdict),
                    OldValue = submission.Verdict,
                    NewValue = nextVerdict,
                },
            ],
        });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        return await mediator.Send(new GetInstituteSubmissionDetailQuery(request.SubmissionId, InstituteSubmissionSources.Contest), ct);
    }

    private static string EnsureAutoScoreSnapshot(string? storedResults, int currentScore)
    {
        try
        {
            if (!string.IsNullOrWhiteSpace(storedResults))
            {
                using var document = System.Text.Json.JsonDocument.Parse(storedResults);
                if (document.RootElement.ValueKind == System.Text.Json.JsonValueKind.Object &&
                    document.RootElement.TryGetProperty("AutoScore", out _))
                    return storedResults;

                if (document.RootElement.ValueKind == System.Text.Json.JsonValueKind.Array)
                    return System.Text.Json.JsonSerializer.Serialize(new { AutoScore = currentScore, Results = document.RootElement });
            }
        }
        catch (System.Text.Json.JsonException)
        {
            // Preserve grading even if old optional result data is malformed.
        }

        return System.Text.Json.JsonSerializer.Serialize(new { AutoScore = currentScore, Results = (object?)null });
    }
}
