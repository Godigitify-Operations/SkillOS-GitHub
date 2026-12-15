using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.Submissions;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class LearnerSubmissionRepository : BaseRepository<LearnerSubmission>, ILearnerSubmissionRepository
{
    public LearnerSubmissionRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }

    public async Task AcquireSubmissionLockAsync(Guid learnerId, Guid? programmeCourseId, Guid workItemId, CancellationToken ct = default)
    {
        var lockKey = $"learner-submission:{learnerId}:{programmeCourseId?.ToString() ?? "self"}:{workItemId}";
        await context.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtextextended({lockKey}, 0))", ct);
    }

    public Task<LearnerSubmission?> GetTrackedWithAttemptsAsync(
        Guid learnerId,
        Guid? programmeCourseId,
        Guid? courseLabId,
        Guid? courseAssignmentId,
        CancellationToken ct = default)
    {
        var query = context.LearnerSubmissions
            .Include(x => x.Attempts)
            .Where(x =>
                x.LearnerId == learnerId &&
                x.ProgrammeCourseId == programmeCourseId &&
                x.IsActive);

        if (courseLabId.HasValue)
            query = query.Where(x => x.CourseLabId == courseLabId.Value);
        else if (courseAssignmentId.HasValue)
            query = query.Where(x => x.CourseAssignmentId == courseAssignmentId.Value);

        return query.FirstOrDefaultAsync(ct);
    }

    public Task<LearnerSubmission?> GetTrackedByIdAsync(Guid submissionId, CancellationToken ct = default)
    {
        return context.LearnerSubmissions.FirstOrDefaultAsync(x => x.Id == submissionId && x.IsActive, ct);
    }

    public Task<LearnerSubmission?> GetTrackedWithAttemptsByIdAsync(Guid submissionId, CancellationToken ct = default)
    {
        return context.LearnerSubmissions
            .Include(x => x.Attempts.Where(a => a.IsActive))
            .FirstOrDefaultAsync(x => x.Id == submissionId && x.IsActive, ct);
    }

    public void TrackNewSubmission(LearnerSubmission submission)
    {
        context.LearnerSubmissions.Add(submission);
    }

    public void TrackNewAttempt(LearnerSubmissionAttempt attempt)
    {
        context.LearnerSubmissionAttempts.Add(attempt);
    }

    public void TrackNewReview(LearnerSubmissionReview review)
    {
        context.LearnerSubmissionReviews.Add(review);
    }
}
