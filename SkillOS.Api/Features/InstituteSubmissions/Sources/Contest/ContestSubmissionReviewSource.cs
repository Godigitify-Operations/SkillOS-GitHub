using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Features.InstituteSubmissions.Queries;
using SkillOS.Api.Features.InstituteSubmissions;
using SkillOS.Domain.Common;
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
    IStringLocalizer localizer)
    : IContestSubmissionReviewSource
{
    public async Task<ErrorOr<InstituteSubmissionDetailDto>> GradeAsync(GradeSubmissionCommand request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeContestSubmissionsAsync(users, submissions, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have permission to review contest submissions.");

        var submission = await submissions.Get()
            .AsNoTracking()
            .Include(x => x.Problem)
            .Include(x => x.Contest)
            .FirstOrDefaultAsync(x => x.Id == request.SubmissionId && !x.IsDeleted, ct);
        if (submission == null || !await scoped.AnyAsync(x => x.Id == request.SubmissionId, ct))
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");
        if (submission.Problem == null || submission.Contest == null)
            return Error.NotFound(ErrorCodes.Contest.NotFound, "Contest problem could not be loaded.");

        if (!long.TryParse(request.ExpectedVersion, out var expectedVersion) ||
            expectedVersion != (submission.UpdatedAt ?? submission.CreatedAt).Ticks)
        {
            return Error.Conflict(ErrorCodes.Submission.Changed, localizer[ErrorCodes.Submission.Changed]);
        }

        var maxPoints = submission.Problem.Points;
        if (request.Score < 0 || request.Score > maxPoints)
        {
            return Error.Validation(
                ErrorCodes.Submission.InvalidScore,
                $"Score must be between 0 and {maxPoints}.");
        }

        if (decimal.Truncate(request.Score) != request.Score)
        {
            return Error.Validation(ErrorCodes.Submission.InvalidScore, "Contest scores must be whole points.");
        }

        var score = (int)request.Score;
        if (score > 0 && score < maxPoints &&
            (!submission.Contest.PartialCreditEvaluation ||
             string.Equals(submission.Contest.ScoringStyle, "passfail", StringComparison.OrdinalIgnoreCase)))
        {
            return Error.Validation(
                ErrorCodes.Submission.InvalidScore,
                "Partial scores are not allowed by this contest's scoring rules.");
        }

        var updatedAt = DateTime.UtcNow;
        var expectedVersionAt = new DateTime(expectedVersion, DateTimeKind.Utc);
        var testResultsJson = EnsureAutoScoreSnapshot(submission.TestResultsJson, submission.Score);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var updated = await db.Set<SkillOS.Domain.InstituteContests.InstituteContestSubmission>()
            .Where(x => x.Id == submission.Id && !x.IsDeleted && (x.UpdatedAt ?? x.CreatedAt) == expectedVersionAt)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(x => x.Score, score)
                .SetProperty(x => x.Verdict, score == 0 ? "Wrong Answer" : score >= maxPoints ? "Accepted" : "Partial")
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
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Contest participant not found.");

        var participant = await participantQuery.FirstAsync(ct);
        await ContestStandingsHelper.RecalculateParticipantStandingsAsync(
            submissions.Get(), submission.Contest, participant, ct);
        participant.UpdatedAt = updatedAt;
        participant.UpdatedBy = user.UserId;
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
