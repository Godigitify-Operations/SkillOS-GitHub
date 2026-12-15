using SkillOS.Domain.Submissions;

namespace SkillOS.Persistance.Interfaces;

public interface ILearnerSubmissionRepository : IBaseRepository<LearnerSubmission>
{
    Task AcquireSubmissionLockAsync(Guid learnerId, Guid? programmeCourseId, Guid workItemId, CancellationToken ct = default);
    Task<LearnerSubmission?> GetTrackedWithAttemptsAsync(Guid learnerId, Guid? programmeCourseId, Guid? courseLabId, Guid? courseAssignmentId, CancellationToken ct = default);
    Task<LearnerSubmission?> GetTrackedByIdAsync(Guid submissionId, CancellationToken ct = default);
    Task<LearnerSubmission?> GetTrackedWithAttemptsByIdAsync(Guid submissionId, CancellationToken ct = default);
    void TrackNewSubmission(LearnerSubmission submission);
    void TrackNewAttempt(LearnerSubmissionAttempt attempt);
    void TrackNewReview(LearnerSubmissionReview review);
}
