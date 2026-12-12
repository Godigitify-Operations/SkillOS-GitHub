using ErrorOr;
using MediatR;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteSubmissions;

public sealed class GetInstituteSubmissionsQuery : IRequest<ErrorOr<PagedResult<InstituteSubmissionRowDto>>>
{
    public Guid? CohortId { get; set; }
    public Guid? ProgrammeCourseId { get; set; }
    public LearnerSubmissionStatus? Status { get; set; }
    public SubmissionWorkItemType? WorkItemType { get; set; }
    public string? Search { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}

public sealed record GetInstituteSubmissionDetailQuery(Guid SubmissionId) : IRequest<ErrorOr<InstituteSubmissionDetailDto>>;

public sealed record GradeSubmissionCommand(Guid SubmissionId, decimal Score, string? FeedbackText)
    : IRequest<ErrorOr<InstituteSubmissionDetailDto>>;

public sealed class InstituteSubmissionRowDto
{
    public Guid SubmissionId { get; set; }
    public Guid LearnerId { get; set; }
    public string LearnerName { get; set; } = string.Empty;
    public string LearnerEmail { get; set; } = string.Empty;
    public Guid ProgrammeCourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseTitle { get; set; } = string.Empty;
    public string BatchName { get; set; } = string.Empty;
    public int Semester { get; set; }
    public string WorkItemCode { get; set; } = string.Empty;
    public string WorkItemTitle { get; set; } = string.Empty;
    public string WorkItemType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int AttemptCount { get; set; }
    public DateTime? LastSubmittedAt { get; set; }
    public decimal? Score { get; set; }
    public int MaxPoints { get; set; }
    public DateTime? GradedAt { get; set; }
}

public sealed class InstituteSubmissionAttemptDto
{
    public Guid AttemptId { get; set; }
    public int AttemptNumber { get; set; }
    public string Kind { get; set; } = string.Empty;
    public DateTime SubmittedAt { get; set; }
    public bool IsLate { get; set; }
    public string? FileName { get; set; }
    public long? FileSizeBytes { get; set; }
    public string? DownloadUrl { get; set; }
    public string? ExternalUrl { get; set; }
    public string? Language { get; set; }
    public string? SourceCode { get; set; }
    public int? TestsPassed { get; set; }
    public int? TestsTotal { get; set; }
    public decimal? AutoScore { get; set; }
    public bool IsCountedForGrade { get; set; }
}

public sealed class InstituteSubmissionDetailDto
{
    public InstituteSubmissionRowDto Summary { get; set; } = new();
    public string? FeedbackText { get; set; }
    public List<InstituteSubmissionAttemptDto> Attempts { get; set; } = [];
}
