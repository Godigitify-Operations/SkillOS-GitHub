namespace SkillOS.Api.Features.InstituteContests.DTOs;

public sealed record InstituteContestProblemDto(
    Guid Id,
    string Code,
    string Title,
    string Difficulty,
    int Points,
    int TestCasesCount,
    int HiddenCasesCount,
    IReadOnlyList<string> Tags,
    int SolvedCount,
    int AttemptsCount);

public sealed record InstituteContestCohortDto(
    Guid Id,
    string Name);

public sealed record InstituteContestDto(
    Guid Id,
    string Slug,
    string Code,
    string Title,
    string? Subtitle,
    string? SeriesName,
    string? Guidelines,
    string Category,
    string CategoryLabel,
    string CompetencyTier,
    string Scope,
    IReadOnlyList<string> Domains,
    IReadOnlyList<string> Environments,
    string CohortName,
    string BatchDetail,
    IReadOnlyList<InstituteContestCohortDto> Cohorts,
    int EnrolledCount,
    int ActiveCount,
    int ProblemsCount,
    int TotalPoints,
    int DurationMinutes,
    string ScheduleSummary,
    string StartIso,
    string? EndIso,
    bool FlexibleStartWindow,
    string SessionType,
    bool GracePeriodEnabled,
    string Status,
    string ProctoringPreset,
    int? IntegrityPercent,
    int FlaggedCount,
    int SubmissionsCount,
    int AcceptanceRate,
    string ScoringStyle,
    string ScoringModel,
    IReadOnlyList<string> Languages,
    bool VirtualReplay,
    bool RealTimeLeaderboard,
    int FreezeLeaderboardMinutes,
    bool AnonymousHandles,
    int TabSwitchLimit,
    bool FullScreenEnforcement,
    bool DisableClipboard,
    bool WinnowingScan,
    bool PartialCreditEvaluation,
    bool AutoIssueCertificate,
    int CompletionBenchmark,
    Guid? ProgrammeCourseId,
    string? LinkedCourseLabel,
    IReadOnlyList<InstituteContestProblemDto> Problems);

public sealed record ContestProblemCellScoreDto(
    string ProblemCode,
    int? Points,
    int MaxPoints,
    int? MinutesElapsed,
    int Attempts,
    string Verdict);

public sealed record ContestLeaderboardRowDto(
    Guid Id,
    int Rank,
    string StudentName,
    string Initials,
    string RollNumber,
    string Section,
    int TotalScore,
    int MaxScore,
    string PenaltyTime,
    IReadOnlyList<ContestProblemCellScoreDto> ProblemCells,
    int TabSwitches,
    string IntegrityNote);

public sealed record ContestSubmissionRowDto(
    Guid Id,
    string SubmittedAt,
    string StudentName,
    string RollNumber,
    string ProblemCode,
    string ProblemTitle,
    string Language,
    string Verdict,
    int Score,
    int RuntimeMs,
    string? SourceCode = null);

public sealed record ContestIntegrityAlertDto(
    Guid Id,
    string DetectedAt,
    string StudentName,
    string RollNumber,
    string Severity,
    string Signal,
    string Detail,
    bool Resolved);

public sealed record ContestAnnouncementDto(
    Guid Id,
    string Message,
    string SentAt);

public sealed record ContestEnrolledStudentDto(
    Guid Id,
    string FullName,
    string Email,
    string RollNumber,
    string CohortName,
    string Status,
    bool HasCheckedIn);

public sealed record ContestMonitorDto(
    InstituteContestDto Contest,
    IReadOnlyList<ContestLeaderboardRowDto> LeaderboardRows,
    IReadOnlyList<ContestSubmissionRowDto> Submissions,
    IReadOnlyList<ContestIntegrityAlertDto> IntegrityAlerts,
    IReadOnlyList<ContestAnnouncementDto> Announcements,
    IReadOnlyList<ContestEnrolledStudentDto> EnrolledStudents);

public sealed record InstituteContestsSummaryDto(
    int TotalAll,
    int LiveCount,
    int UpcomingCount,
    int DraftCount,
    int EndedCount,
    int LiveParticipants,
    int TotalEnrolled,
    double AvgIntegrity,
    string? NextUpcomingTitle,
    IReadOnlyList<string> CohortOptions);

public sealed record InstituteContestsPageDto(
    IReadOnlyList<InstituteContestDto> Items,
    int TotalCount,
    int Page,
    int PageSize,
    InstituteContestsSummaryDto Summary);

public sealed record ContestInstitutionCohortDto(Guid Id, string Name, string Code);

public sealed record ContestInstitutionOptionDto(
    Guid Id,
    string Name,
    string Slug,
    IReadOnlyList<ContestInstitutionCohortDto> Cohorts);

public sealed record ContestProblemBankItemDto(
    Guid Id,
    string Code,
    string Title,
    string Difficulty,
    int Points,
    int TestCasesCount,
    int HiddenCasesCount,
    IReadOnlyList<string> Tags);
