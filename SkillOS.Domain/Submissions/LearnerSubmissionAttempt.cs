using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Submissions;

[Table("tbl_learner_submission_attempts")]
public class LearnerSubmissionAttempt : AuditableGuidBase
{
    public Guid SubmissionId { get; set; }
    public LearnerSubmission? Submission { get; set; }

    public int AttemptNumber { get; set; }
    public SubmissionAttemptKind Kind { get; set; }
    public DateTime SubmittedAt { get; set; }
    public bool IsLate { get; set; }
    public bool AcademicIntegrityDeclared { get; set; }

    // Assignment (file / external link) fields
    public string? FileBlobKey { get; set; }
    public string? FileName { get; set; }
    public long? FileSizeBytes { get; set; }
    public string? ContentType { get; set; }
    public string? ExternalUrl { get; set; }

    // Lab (code / test execution) fields
    public string? Language { get; set; }
    public string? SourceCode { get; set; }
    public int? TestsPassed { get; set; }
    public int? TestsTotal { get; set; }
    public decimal? AutoScore { get; set; }
    public int? ExecutionTimeMs { get; set; }
    public string? TestResultsJson { get; set; }

    public bool IsCountedForGrade { get; set; } = true;

    public override string? GetEntityName() => $"Attempt {AttemptNumber}";
}
