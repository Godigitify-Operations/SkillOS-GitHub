using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.LearnerSubmissions;

public sealed record GetLearnerSubmissions : IRequest<ErrorOr<SubmissionsOverviewDto>>;

public sealed record GetLearnerSubmissionDetail(Guid WorkItemId) : IRequest<ErrorOr<SubmissionDetailDto>>;

public sealed record RequestAssignmentUploadUrl(Guid WorkItemId, string FileName, long FileSizeBytes)
    : IRequest<ErrorOr<SubmissionUploadUrlDto>>;

public sealed record UploadSubmissionFileCommand(Guid WorkItemId, string FileName, long FileSizeBytes, Stream Content)
    : IRequest<ErrorOr<SubmissionUploadedFileDto>>;

public sealed record SubmitAssignmentCommand(
    Guid WorkItemId,
    string? BlobKey,
    string? FileName,
    long? FileSizeBytes,
    string? ContentType,
    string? ExternalUrl,
    bool AcademicIntegrityDeclared) : IRequest<ErrorOr<SubmissionDetailDto>>;

public sealed record SubmitLabCommand(
    Guid WorkItemId,
    string? Language,
    string? SourceCode,
    string? BlobKey,
    string? FileName,
    long? FileSizeBytes,
    string? ContentType,
    string? ExternalUrl,
    bool AcademicIntegrityDeclared) : IRequest<ErrorOr<SubmissionDetailDto>>;

public sealed record RunLabSampleCommand(
    Guid WorkItemId,
    string? Language,
    string SourceCode) : IRequest<ErrorOr<RunLabSampleResultDto>>;

public sealed record RunLabSampleCaseResultDto(
    string TestCaseId,
    string Title,
    bool Passed,
    string Verdict,
    int RuntimeMs,
    string? Input,
    string ExpectedOutput,
    string ActualOutput,
    string? ErrorOutput);

public sealed record RunLabSampleResultDto(
    string Verdict,
    int PassedCount,
    int TotalCount,
    int MaxRuntimeMs,
    IReadOnlyList<RunLabSampleCaseResultDto> Cases);

public sealed record DownloadSubmissionAttempt(Guid WorkItemId, Guid AttemptId)
    : IRequest<ErrorOr<SubmissionMediaLinkDto>>;

public sealed record DownloadSubmissionBriefFile(Guid WorkItemId, Guid FileId)
    : IRequest<ErrorOr<SubmissionMediaLinkDto>>;

public sealed record SubmissionMediaLinkDto(string Url);

public sealed record SubmissionUploadUrlDto(string UploadUrl, string BlobKey, DateTime ExpiresAtUtc);

public sealed record SubmissionUploadedFileDto(string BlobKey, string FileName, long FileSizeBytes, string ContentType);

public sealed class SubmissionsOverviewDto
{
    public string TermLabel { get; set; } = string.Empty;
    public List<SubmissionCourseDto> Courses { get; set; } = [];
    public List<SubmissionItemDto> Items { get; set; } = [];
    public List<string> Insights { get; set; } = [];
}

public sealed class SubmissionCourseDto
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Color { get; set; } = "#364DD2";
    public string Instructor { get; set; } = string.Empty;
    public int LabsPassed { get; set; }
    public int LabsTotal { get; set; }
    public int AssignmentsDone { get; set; }
    public int AssignmentsTotal { get; set; }
    public int? GradedAveragePct { get; set; }
    public int ProgressPct { get; set; }
}

public sealed class SubmissionAttentionDto
{
    public string Tone { get; set; } = "amber";
    public string Note { get; set; } = string.Empty;
}

public sealed class SubmissionAiBadgeDto
{
    public string Label { get; set; } = string.Empty;
    public bool Flagged { get; set; }
}

public sealed class SubmissionItemDto
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string CourseId { get; set; } = string.Empty;
    public string Module { get; set; } = string.Empty;
    public string Kind { get; set; } = "assignment";
    public string Status { get; set; } = "todo";
    public int Points { get; set; }
    public string? Brief { get; set; }
    public DateTime? DueAt { get; set; }
    public DateTime? OpensAt { get; set; }
    public DateTime? LateWindowClosesAt { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public decimal? Score { get; set; }
    public int? AttemptsUsed { get; set; }
    public int? MaxAttempts { get; set; }
    public int? TestsPassed { get; set; }
    public int? TestsTotal { get; set; }
    public string? SubmissionFormat { get; set; }
    public SubmissionAiBadgeDto? Ai { get; set; }
    public SubmissionAttentionDto? Attention { get; set; }
}

public sealed class SubmissionProgressStepDto
{
    public string Label { get; set; } = string.Empty;
    public string Detail { get; set; } = string.Empty;
    public string State { get; set; } = "pending";
}

public sealed class SubmissionTestResultDto
{
    public string Name { get; set; } = string.Empty;
    public bool Passed { get; set; }
    public string? ResultLabel { get; set; }
    public string? Time { get; set; }
    public string? Details { get; set; }
    public bool DetailsMono { get; set; }
}

public sealed class SubmissionTestsSectionDto
{
    public string Summary { get; set; } = string.Empty;
    public List<SubmissionTestResultDto> Rows { get; set; } = [];
}

public sealed class SubmissionCodeDto
{
    public string FileName { get; set; } = string.Empty;
    public string Source { get; set; } = string.Empty;
    public string? Language { get; set; }
}

public sealed class SubmissionAttemptDto
{
    public string Id { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public bool Counted { get; set; }
    public bool HasDownload { get; set; }
}

public sealed class LabStarterFileViewDto
{
    public string Id { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public string? Content { get; set; }
    public bool IsReadOnly { get; set; }
}

public sealed class LabVisibleTestCaseDto
{
    public string Title { get; set; } = string.Empty;
    public string? Input { get; set; }
    public string ExpectedOutput { get; set; } = string.Empty;
    public int PointsWeight { get; set; }
}

public sealed class SubmissionAttemptsSectionDto
{
    public List<SubmissionAttemptDto> Rows { get; set; } = [];
    public string? Note { get; set; }
}

public sealed class SubmissionFeedbackDto
{
    public string By { get; set; } = string.Empty;
    public string Initials { get; set; } = string.Empty;
    public DateTime GradedAt { get; set; }
    public string AttemptLabel { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
}

public sealed class SubmissionBriefFileDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Size { get; set; }
    public bool IsExternal { get; set; }
}

public sealed class SubmissionBriefDto
{
    public string Text { get; set; } = string.Empty;
    public List<string> Tasks { get; set; } = [];
    public List<SubmissionBriefFileDto> Files { get; set; } = [];
}

public sealed class SubmissionUploadRulesDto
{
    public string FileTypes { get; set; } = "PDF";
    public int MaxFileMb { get; set; } = 20;
    public bool AllowsLink { get; set; } = true;
}

public sealed class SubmissionDetailDto
{
    public SubmissionItemDto Item { get; set; } = new();
    public SubmissionCourseDto Course { get; set; } = new();
    public string CategoryLabel { get; set; } = string.Empty;
    public string? SubmissionType { get; set; }
    public string? Language { get; set; }
    public List<string>? AllowedLanguages { get; set; }
    public Dictionary<string, string>? StarterTemplates { get; set; }
    public int? PassPoints { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public string? LatePolicy { get; set; }
    public List<SubmissionProgressStepDto>? Progress { get; set; }
    public SubmissionTestsSectionDto? Tests { get; set; }
    public SubmissionCodeDto? Code { get; set; }
    public List<LabStarterFileViewDto>? StarterFiles { get; set; }
    public List<LabVisibleTestCaseDto>? TestCases { get; set; }
    public SubmissionAttemptsSectionDto? Attempts { get; set; }
    public SubmissionFeedbackDto? Feedback { get; set; }
    public SubmissionBriefDto? Brief { get; set; }
    public SubmissionUploadRulesDto? Upload { get; set; }
}

public sealed record GetLearnerContestResult(Guid ContestId) : IRequest<ErrorOr<LearnerContestResultDto>>;

public sealed class LearnerContestResultDto
{
    public Guid ContestId { get; set; }
    public string ContestSlug { get; set; } = string.Empty;
    public string ContestCode { get; set; } = string.Empty;
    public string ContestTitle { get; set; } = string.Empty;
    public string Status { get; set; } = "Graded";
    public DateTime? SubmittedAtUtc { get; set; }
    public int DurationMinutes { get; set; }
    public int TotalMarks { get; set; }
    public int YourScore { get; set; }
    public int AccuracyPercent { get; set; }
    public int AutoGradedMarks { get; set; }
    public int ManualAdjustment { get; set; }
    public DateTime? GradedAtUtc { get; set; }
    public string GradedBy { get; set; } = "Auto-graded";
    public string GradingSummaryNote { get; set; } = string.Empty;
    public LearnerContestEvaluationDto Evaluation { get; set; } = new();
    public List<LearnerContestQuestionResultDto> Questions { get; set; } = [];
    public LearnerContestLeaderboardDto Leaderboard { get; set; } = new();
}

public sealed class LearnerContestEvaluationDto
{
    public bool IsFinalized { get; set; }
    public bool AutoEvaluationDone { get; set; }
    public bool PlagiarismCheckDone { get; set; }
    public bool AdminReviewDone { get; set; }
    public bool FinalGradingDone { get; set; }
    public string EvaluationType { get; set; } = "Auto-graded";
    public string EvaluationVersion { get; set; } = "v1.0";
    public bool PlagiarismScanEnabled { get; set; }
    public int? SimilarityPercent { get; set; }
    public string IntegrityNote { get; set; } = "Clean";
    public string? EvaluatorNotes { get; set; }
}

public sealed class LearnerContestQuestionResultDto
{
    public Guid ProblemId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Prompt { get; set; }
    public string Difficulty { get; set; } = "Medium";
    public int MaxMarks { get; set; }
    public int YourMarks { get; set; }
    public int AutoGradedMarks { get; set; }
    public int ManualAdjustment { get; set; }
    public string Verdict { get; set; } = "Not Attempted";
    public bool IsCorrect { get; set; }
    public string StatusLabel { get; set; } = "Not Attempted";
    public string? Language { get; set; }
    public string? SourceCode { get; set; }
    public int? RuntimeMs { get; set; }
    public int TestsPassed { get; set; }
    public int TestsTotal { get; set; }
    public List<LearnerContestTestCaseResultDto> TestResults { get; set; } = [];
}

public sealed class LearnerContestTestCaseResultDto
{
    public int Index { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Input { get; set; } = string.Empty;
    public string ExpectedOutput { get; set; } = string.Empty;
    public string ActualOutput { get; set; } = string.Empty;
    public bool? Passed { get; set; }
    public string? Verdict { get; set; }
    public bool IsHidden { get; set; }
}

public sealed class LearnerContestLeaderboardDto
{
    public int? YourRank { get; set; }
    public int TotalParticipants { get; set; }
    public int? Percentile { get; set; }
    public bool AutoIssueCertificate { get; set; }
    public bool CertificateEarned { get; set; }
    public List<LearnerContestLeaderboardRowDto> Rows { get; set; } = [];
}

public sealed class LearnerContestLeaderboardRowDto
{
    public int Rank { get; set; }
    public string Initials { get; set; } = string.Empty;
    public string StudentName { get; set; } = string.Empty;
    public string RollNumber { get; set; } = string.Empty;
    public int Score { get; set; }
    public int MaxMarks { get; set; }
    public bool IsCurrentUser { get; set; }
    public bool IsSameInstitute { get; set; }
}
