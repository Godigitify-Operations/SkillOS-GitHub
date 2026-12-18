using ErrorOr;
using MediatR;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteSubmissions;

public static class InstituteSubmissionSources
{
    public const string LearnerWork = "LearnerWork";
    public const string Contest = "Contest";
}

public sealed class GetInstituteSubmissionsQuery : IRequest<ErrorOr<PagedResult<InstituteSubmissionRowDto>>>
{
    public Guid? CohortId { get; set; }
    public Guid? ProgrammeCourseId { get; set; }
    public Guid? ContestId { get; set; }
    public Guid? WorkItemId { get; set; }
    public LearnerSubmissionStatus? Status { get; set; }
    public SubmissionWorkItemType? WorkItemType { get; set; }
    public string? Search { get; set; }
    public string? StudentSearch { get; set; }
    public string? WorkItemSearch { get; set; }
    public DateTime? SubmittedFrom { get; set; }
    public DateTime? SubmittedTo { get; set; }
    public string? SortBy { get; set; } = "lastSubmittedAt";
    public string? SortDirection { get; set; } = "desc";
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

public sealed class GetInstituteSubmissionsSummaryQuery : IRequest<ErrorOr<InstituteSubmissionSummaryDto>>
{
    public Guid? CohortId { get; set; }
    public Guid? ProgrammeCourseId { get; set; }
    public Guid? ContestId { get; set; }
    public Guid? WorkItemId { get; set; }
    public SubmissionWorkItemType? WorkItemType { get; set; }
    public string? Search { get; set; }
}

public sealed class GetInstituteSubmissionFiltersQuery : IRequest<ErrorOr<PagedResult<InstituteSubmissionFilterOptionDto>>>
{
    public string Kind { get; set; } = string.Empty;
    public string? Search { get; set; }
    public Guid? CohortId { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

public sealed class GetNextInstituteSubmissionQuery : IRequest<ErrorOr<InstituteNextSubmissionDto>>
{
    public Guid? CohortId { get; set; }
    public Guid? ProgrammeCourseId { get; set; }
    public Guid? ContestId { get; set; }
    public Guid? WorkItemId { get; set; }
    public SubmissionWorkItemType? WorkItemType { get; set; }
    public string? Search { get; set; }
    public string? StudentSearch { get; set; }
    public string? WorkItemSearch { get; set; }
    public DateTime? SubmittedFrom { get; set; }
    public DateTime? SubmittedTo { get; set; }
    public string? SortBy { get; set; } = "lastSubmittedAt";
    public string? SortDirection { get; set; } = "desc";
    public Guid? ExcludeSubmissionId { get; set; }
}

public sealed record GetInstituteSubmissionDetailQuery(Guid SubmissionId, string Source = InstituteSubmissionSources.LearnerWork) : IRequest<ErrorOr<InstituteSubmissionDetailDto>>;

public sealed record GradeSubmissionCommand(
    Guid SubmissionId,
    Guid AttemptId,
    string ExpectedVersion,
    decimal Score,
    string? FeedbackText,
    string Source = InstituteSubmissionSources.LearnerWork)
    : IRequest<ErrorOr<InstituteSubmissionDetailDto>>;

public sealed record DownloadInstituteSubmissionAttemptQuery(Guid SubmissionId, Guid AttemptId, string Source = InstituteSubmissionSources.LearnerWork)
    : IRequest<ErrorOr<InstituteSubmissionDownloadDto>>;

public sealed record DownloadInstituteSubmissionBriefFileQuery(Guid SubmissionId, Guid FileId, string Source = InstituteSubmissionSources.LearnerWork)
    : IRequest<ErrorOr<InstituteSubmissionDownloadDto>>;

public sealed class InstituteSubmissionRowDto
{
    public Guid SubmissionId { get; set; }
    public string Source { get; set; } = InstituteSubmissionSources.LearnerWork;
    public Guid LearnerId { get; set; }
    public string LearnerName { get; set; } = string.Empty;
    public string LearnerEmail { get; set; } = string.Empty;
    public string? RollNumber { get; set; }
    public Guid? CohortId { get; set; }
    public Guid ProgrammeCourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseTitle { get; set; } = string.Empty;
    public string BatchName { get; set; } = string.Empty;
    public int Semester { get; set; }
    public Guid WorkItemId { get; set; }
    public string WorkItemCode { get; set; } = string.Empty;
    public string WorkItemTitle { get; set; } = string.Empty;
    public string WorkItemType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int AttemptCount { get; set; }
    public Guid? CountedAttemptId { get; set; }
    public bool IsLate { get; set; }
    public DateTime? LastSubmittedAt { get; set; }
    public decimal? Score { get; set; }
    public int MaxPoints { get; set; }
    public DateTime? GradedAt { get; set; }
    public string? GradedByName { get; set; }
    public bool IsEdited { get; set; }
    public int? RuntimeMs { get; set; }
}

public sealed class InstituteSubmissionSummaryDto
{
    public int Total { get; set; }
    public int NeedsGrading { get; set; }
    public int Graded { get; set; }
    public int AutoGraded { get; set; }
    public int DistinctLearners { get; set; }
    public int Labs { get; set; }
    public int Assignments { get; set; }
    public int Contests { get; set; }
}

public sealed class InstituteSubmissionFilterOptionDto
{
    public Guid Id { get; set; }
    public string Label { get; set; } = string.Empty;
}

public sealed class InstituteNextSubmissionDto
{
    public Guid? SubmissionId { get; set; }
    public string? Source { get; set; }
}

public sealed class InstituteSubmissionBriefFileDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public bool IsExternal { get; set; }
}

public sealed class InstituteSubmissionBriefDto
{
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string ContentFormat { get; set; } = "html";
    public DateTime? DueAt { get; set; }
    public List<InstituteSubmissionBriefFileDto> Files { get; set; } = [];
}

public sealed class InstituteSubmissionReviewerDto
{
    public Guid? UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTime ReviewedAt { get; set; }
}

public sealed class InstituteSubmissionReviewHistoryDto
{
    public Guid Id { get; set; }
    public Guid? AttemptId { get; set; }
    public string Action { get; set; } = string.Empty;
    public decimal? Score { get; set; }
    public int MaxPoints { get; set; }
    public string? FeedbackText { get; set; }
    public string? ReviewerName { get; set; }
    public DateTime ReviewedAt { get; set; }
    public bool IsLegacyOrigin { get; set; }
}

public sealed class InstituteSubmissionTestResultDto
{
    public string Name { get; set; } = string.Empty;
    public bool? Passed { get; set; }
    public string? Verdict { get; set; }
    public int? RuntimeMs { get; set; }
    public bool IsHidden { get; set; }
    public string? Details { get; set; }
    public string? Input { get; set; }
    public string? ExpectedOutput { get; set; }
    public string? ActualOutput { get; set; }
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
    public string? ContentType { get; set; }
    public string? DownloadUrl { get; set; }
    public string? ExternalUrl { get; set; }
    public string? Language { get; set; }
    public string? SourceCode { get; set; }
    public int? TestsPassed { get; set; }
    public int? TestsTotal { get; set; }
    public decimal? AutoScore { get; set; }
    public int? ExecutionTimeMs { get; set; }
    public List<InstituteSubmissionTestResultDto>? TestResults { get; set; }
    public bool IsCountedForGrade { get; set; }
}

public sealed class InstituteSubmissionDetailDto
{
    public InstituteSubmissionRowDto Summary { get; set; } = new();
    public string Version { get; set; } = "1";
    public Guid CountedAttemptId { get; set; }
    public Guid? ReviewedAttemptId { get; set; }
    public string? FeedbackText { get; set; }
    public InstituteSubmissionBriefDto Brief { get; set; } = new();
    public InstituteSubmissionReviewerDto? Reviewer { get; set; }
    public List<InstituteSubmissionReviewHistoryDto> ReviewHistory { get; set; } = [];
    public List<InstituteSubmissionAttemptDto> Attempts { get; set; } = [];
}

public sealed class InstituteSubmissionDownloadDto
{
    public string Url { get; set; } = string.Empty;
    public DateTime? ExpiresAtUtc { get; set; }
}
