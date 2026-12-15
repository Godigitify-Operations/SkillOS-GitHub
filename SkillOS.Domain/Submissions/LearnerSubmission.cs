using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Domain.User;

namespace SkillOS.Domain.Submissions;

[Table("tbl_learner_submissions")]
public class LearnerSubmission : AuditableGuidBase
{
    public Guid LearnerId { get; set; }
    public Learner? Learner { get; set; }

    public Guid? ProgrammeCourseId { get; set; }
    public ProgrammeCourse? ProgrammeCourse { get; set; }

    public SubmissionWorkItemType WorkItemType { get; set; }

    public Guid? CourseLabId { get; set; }
    public CourseLab? CourseLab { get; set; }

    public Guid? CourseAssignmentId { get; set; }
    public CourseAssignment? CourseAssignment { get; set; }

    public LearnerSubmissionStatus Status { get; set; } = LearnerSubmissionStatus.Submitted;
    public int LatestAttemptNumber { get; set; }

    public DateTime? FirstSubmittedAt { get; set; }
    public DateTime? LastSubmittedAt { get; set; }

    public decimal? Score { get; set; }
    public int MaxPoints { get; set; }

    public Guid? GradedByUserId { get; set; }
    public SkillOS.Domain.User.User? GradedByUser { get; set; }
    public DateTime? GradedAt { get; set; }
    public string? FeedbackText { get; set; }

    public long ReviewVersion { get; set; } = 1;
    public Guid? ReviewedAttemptId { get; set; }
    public LearnerSubmissionAttempt? ReviewedAttempt { get; set; }

    public ICollection<LearnerSubmissionAttempt> Attempts { get; set; } = new List<LearnerSubmissionAttempt>();
    public ICollection<LearnerSubmissionReview> Reviews { get; set; } = new List<LearnerSubmissionReview>();

    public override string? GetEntityName() => $"{WorkItemType}:{(CourseLabId ?? CourseAssignmentId)}";
}
