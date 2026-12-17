using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteSubmissions.Queries;
using SkillOS.Api.Features.InstituteSubmissions.Sources.Contest;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Submissions;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteSubmissions.Commands;

internal static class SubmissionReviewTransactionHelper
{
    public static async Task<ErrorOr<InstituteSubmissionDetailDto>> ExecuteReviewMutationAsync(
        IUserRepository users,
        ILearnerSubmissionRepository submissions,
        ICohortMentorRepository cohortMentors,
        UserContext user,
        IMediator mediator,
        IStringLocalizer localizer,
        Guid submissionId,
        Guid attemptId,
        string expectedVersion,
        Func<LearnerSubmission, LearnerSubmissionAttempt, DateTime, ErrorOr<Success>> applyMutation,
        CancellationToken ct)
    {
        if (!long.TryParse(expectedVersion?.Trim(), out var parsedExpectedVersion))
            return Error.Validation(ErrorCodes.Validation.InvalidFormat, "Expected version must be a valid integer string.");

        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have permission to review submissions.");

        var lockTarget = await scoped
            .Where(x => x.Id == submissionId)
            .Select(x => new
            {
                x.Id,
                x.LearnerId,
                x.ProgrammeCourseId,
                WorkItemId = x.CourseLabId ?? x.CourseAssignmentId ?? Guid.Empty,
            })
            .FirstOrDefaultAsync(ct);

        if (lockTarget == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        await using var tx = await submissions.BeginTransactionAsync(ct);
        await submissions.AcquireSubmissionLockAsync(
            lockTarget.LearnerId,
            lockTarget.ProgrammeCourseId,
            lockTarget.WorkItemId,
            ct);

        // Re-check scope & load tracked aggregate with active attempts under the advisory lock.
        var stillAuthorized = await scoped.AnyAsync(x => x.Id == submissionId, ct);
        if (!stillAuthorized)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        var submission = await submissions.GetTrackedWithAttemptsByIdAsync(submissionId, ct);
        if (submission == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        if (submission.ReviewVersion != parsedExpectedVersion)
        {
            return Error.Conflict(
                ErrorCodes.Submission.Changed,
                localizer[ErrorCodes.Submission.Changed]);
        }

        var countedAttempts = submission.Attempts.Where(a => a.IsActive && a.IsCountedForGrade).ToList();
        if (countedAttempts.Count != 1)
        {
            return Error.Conflict(
                ErrorCodes.Submission.CountedAttemptInvariant,
                localizer[ErrorCodes.Submission.CountedAttemptInvariant]);
        }

        var countedAttempt = countedAttempts[0];
        if (countedAttempt.Id != attemptId)
        {
            return Error.Conflict(
                ErrorCodes.Submission.AttemptSuperseded,
                localizer[ErrorCodes.Submission.AttemptSuperseded]);
        }

        var now = DateTime.UtcNow;
        var mutationResult = applyMutation(submission, countedAttempt, now);
        if (mutationResult.IsError)
            return mutationResult.Errors;

        try
        {
            await submissions.SaveChangesAsync(ct);
            await submissions.CommitTransactionAsync(tx, ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Error.Conflict(
                ErrorCodes.Submission.Changed,
                localizer[ErrorCodes.Submission.Changed]);
        }

        return await mediator.Send(new GetInstituteSubmissionDetailQuery(submission.Id), ct);
    }
}

public sealed class GradeSubmissionCommandHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    IContestSubmissionReviewSource contestSource,
    UserContext user,
    IMediator mediator,
    IStringLocalizer localizer)
    : IRequestHandler<GradeSubmissionCommand, ErrorOr<InstituteSubmissionDetailDto>>
{
    public async Task<ErrorOr<InstituteSubmissionDetailDto>> Handle(GradeSubmissionCommand request, CancellationToken ct)
    {
        if (string.Equals(request.Source, InstituteSubmissionSources.Contest, StringComparison.OrdinalIgnoreCase))
            return await contestSource.GradeAsync(request, ct);

        if (!string.Equals(request.Source, InstituteSubmissionSources.LearnerWork, StringComparison.OrdinalIgnoreCase))
            return Error.Validation(ErrorCodes.Validation.InvalidFormat, "Unsupported submission source.");

        return await SubmissionReviewTransactionHelper.ExecuteReviewMutationAsync(
            users,
            submissions,
            cohortMentors,
            user,
            mediator,
            localizer,
            request.SubmissionId,
            request.AttemptId,
            request.ExpectedVersion,
            (submission, countedAttempt, now) =>
            {
                if (request.Score < 0 || request.Score > submission.MaxPoints)
                {
                    return Error.Validation(
                        ErrorCodes.Submission.InvalidScore,
                        $"Score must be between 0 and {submission.MaxPoints}.");
                }

                if (decimal.Round(request.Score, 2) != request.Score)
                {
                    return Error.Validation(
                        ErrorCodes.Submission.InvalidScore,
                        "Score can have at most two decimal places.");
                }

                var trimmedFeedback = string.IsNullOrWhiteSpace(request.FeedbackText)
                    ? null
                    : request.FeedbackText.Trim();

                if (trimmedFeedback != null && trimmedFeedback.Length > 10000)
                {
                    return Error.Validation(
                        ErrorCodes.Submission.InvalidFeedback,
                        localizer[ErrorCodes.Submission.InvalidFeedback]);
                }

                submission.Score = request.Score;
                submission.FeedbackText = trimmedFeedback;
                submission.Status = LearnerSubmissionStatus.Graded;
                submission.GradedByUserId = user.UserId;
                submission.GradedAt = now;
                submission.ReviewedAttemptId = countedAttempt.Id;
                submission.ReviewVersion += 1;
                submission.UpdatedAt = now;
                submission.UpdatedBy = user.UserId;

                submissions.TrackNewReview(new LearnerSubmissionReview
                {
                    Id = Guid.CreateVersion7(),
                    SubmissionId = submission.Id,
                    AttemptId = countedAttempt.Id,
                    Action = SubmissionReviewAction.Graded,
                    Score = request.Score,
                    MaxPoints = submission.MaxPoints,
                    FeedbackText = trimmedFeedback,
                    ActorUserId = user.UserId,
                    ReviewedAt = now,
                    IsLegacyOrigin = false,
                    CreatedBy = user.UserId,
                });

                return Result.Success;
            },
            ct);
    }
}
