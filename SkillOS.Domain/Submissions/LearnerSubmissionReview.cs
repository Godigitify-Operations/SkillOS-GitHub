using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Submissions;

[Table("tbl_learner_submission_reviews")]
public class LearnerSubmissionReview : AuditableGuidBase
{
    public Guid SubmissionId { get; set; }
    public LearnerSubmission? Submission { get; set; }

    public Guid? AttemptId { get; set; }
    public LearnerSubmissionAttempt? Attempt { get; set; }

    public SubmissionReviewAction Action { get; set; }
    public decimal? Score { get; set; }
    public int MaxPoints { get; set; }
    public string? FeedbackText { get; set; }

    public Guid? ActorUserId { get; set; }
    public SkillOS.Domain.User.User? ActorUser { get; set; }
    public DateTime ReviewedAt { get; set; }

    public bool IsLegacyOrigin { get; set; }

    public override string? GetEntityName() => $"{Action}:{SubmissionId}";
}
