namespace SkillOS.Api.Features.InstituteContests.DTOs;

public sealed record ContestProblemTestCaseDto(
    Guid Id,
    string Title,
    string? Input,
    string ExpectedOutput,
    bool IsHidden,
    int PointsWeight);

public sealed record ProblemFunctionParameterDto(
    string Name,
    string Type);

public sealed record ProblemFunctionSignatureDto(
    string FunctionName,
    string ReturnType,
    IReadOnlyList<ProblemFunctionParameterDto> Parameters);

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
    int AttemptsCount,
    string? Description = null,
    string? SetupSql = null,
    IReadOnlyList<ContestProblemTestCaseDto>? TestCases = null,
    IReadOnlyDictionary<string, string>? RunnerTemplateOverrides = null,
    ProblemFunctionSignatureDto? FunctionSignature = null);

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
    IReadOnlyList<InstituteContestProblemDto> Problems,
    Guid? UniversityId = null);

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
    bool Resolved,
    int TabSwitches = 0,
    int TabSwitchLimit = 0,
    bool AutoSubmitTriggered = false,
    int AudioAlertsCount = 0,
    int MultiFaceAlertsCount = 0,
    bool TestCancelled = false,
    string? CancellationReason = null);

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

public sealed record ContestCancelledParticipantDto(
    Guid ParticipantId,
    Guid? AlertId,
    string StudentName,
    string RollNumber,
    string CancellationReason,
    string CancelledAt,
    string ReviewStatus);

public sealed record ContestMonitorDto(
    InstituteContestDto Contest,
    IReadOnlyList<ContestLeaderboardRowDto> LeaderboardRows,
    IReadOnlyList<ContestSubmissionRowDto> Submissions,
    IReadOnlyList<ContestIntegrityAlertDto> IntegrityAlerts,
    IReadOnlyList<ContestAnnouncementDto> Announcements,
    IReadOnlyList<ContestEnrolledStudentDto> EnrolledStudents,
    IReadOnlyList<ContestCancelledParticipantDto> CancelledParticipants);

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

public sealed record ContestInstitutionCohortDto(Guid Id, string Name, string Code, int StudentCount = 0);

public sealed record ContestInstitutionOptionDto(
    Guid Id,
    string Name,
    string Slug,
    IReadOnlyList<ContestInstitutionCohortDto> Cohorts);

public sealed record ContestInstitutionsLookupDto(
    IReadOnlyList<ContestInstitutionOptionDto> Institutions,
    int GlobalLearnerCount);

public sealed record ContestProblemBankItemDto(
    Guid Id,
    string Code,
    string Title,
    string Difficulty,
    int Points,
    int TestCasesCount,
    int HiddenCasesCount,
    IReadOnlyList<string> Tags);

public sealed record LearnerContestCardDto(
    Guid Id,
    string Slug,
    string Code,
    string Title,
    string? Subtitle,
    string Status,
    string Scope,
    string Category,
    string Difficulty,
    int DurationMinutes,
    int ProblemsCount,
    int ParticipantsCount,
    string StartIso,
    string? EndIso,
    IReadOnlyList<string> Tags,
    bool IsJoined,
    bool HasSubmitted = false,
    string Phase = "upcoming",
    bool RegistrationOpen = true,
    string StudentStatus = "not_enrolled",
    string StudentAction = "enroll");

public sealed record LearnerContestSampleTestCaseDto(
    Guid Id,
    string Title,
    string? Input,
    string ExpectedOutput,
    int PointsWeight);

public sealed record LearnerContestProblemDetailDto(
    Guid Id,
    string Code,
    string Title,
    string? Description,
    string Difficulty,
    int Points,
    IReadOnlyList<string> Tags,
    int TestCasesCount,
    int HiddenCasesCount,
    IReadOnlyList<LearnerContestSampleTestCaseDto> SampleTestCases);

public sealed record LearnerContestsSummaryDto(
    int AllCount,
    int OngoingCount,
    int UpcomingCount,
    int CompletedCount,
    int MyContestsCount,
    IReadOnlyList<string> SkillOptions,
    IReadOnlyList<string> DifficultyOptions);

public sealed record LearnerContestsPageDto(
    IReadOnlyList<LearnerContestCardDto> Items,
    int TotalCount,
    int Page,
    int PageSize,
    LearnerContestsSummaryDto Summary);

public sealed record LearnerLeaderboardContestOptionDto(
    Guid Id,
    string Slug,
    string Title);

public sealed record LearnerLeaderboardRowDto(
    int Rank,
    Guid ParticipantId,
    string StudentName,
    string RollNumber,
    Guid ContestId,
    string ContestSlug,
    string ContestTitle,
    int SolvedCount,
    int PenaltySeconds,
    int TotalScore,
    bool IsCurrentUser);

public sealed record LearnerLeaderboardPageDto(
    IReadOnlyList<LearnerLeaderboardRowDto> Rows,
    IReadOnlyList<LearnerLeaderboardContestOptionDto> ContestOptions,
    int TotalCount = 0,
    int Page = 1,
    int PageSize = 100);

public sealed record LearnerAnalyticsMonthlyPointDto(
    string Month,
    int AttemptedCount,
    double AverageScorePercent);

public sealed record LearnerSkillMasteryDto(
    string Skill,
    int AccuracyPercent);

public sealed record LearnerContestReportRowDto(
    Guid ContestId,
    Guid ParticipantId,
    string CandidateName,
    string RollNumber,
    int ScorePoints,
    int MaximumPoints,
    string Slug,
    string Title,
    string Category,
    string Difficulty,
    string AttemptDateIso,
    int? Rank,
    int ParticipantsCount,
    int SolvedCount,
    int ProblemsCount,
    int ScorePercent,
    int AccuracyPercent,
    string Status);

public sealed record LearnerContestAnalyticsDto(
    int AttemptedCount,
    int InProgressCount,
    int UpcomingCount,
    int CompletedCount,
    int WinsCount,
    int Top3Count,
    int ParticipatedOnlyCount,
    int TotalXp,
    double AverageScorePercent,
    string BestRankLabel,
    string BestRankContext,
    double OverallAccuracyPercent,
    int TotalSolvedCount,
    int TotalProblemsCount,
    int GrowthPercent,
    int PeakScorePercent,
    IReadOnlyList<LearnerAnalyticsMonthlyPointDto> MonthlySeries,
    IReadOnlyList<LearnerSkillMasteryDto> SkillMastery,
    IReadOnlyList<LearnerContestReportRowDto> RecentReports);

public sealed record LearnerContestSyllabusSectionDto(
    string Title,
    string Subtitle,
    int ProblemsCount,
    int Points);

public sealed record LearnerContestProblemDto(
    Guid Id,
    string Code,
    string Title,
    string? Description,
    string Difficulty,
    int Points,
    int TestCasesCount,
    int HiddenCasesCount,
    IReadOnlyList<string> Tags,
    IReadOnlyList<LearnerContestSampleTestCaseDto> SampleTestCases,
    IReadOnlyDictionary<string, string>? StarterCodeByLanguage = null);

public sealed record LearnerContestScoreSummaryDto(
    Guid ParticipantId,
    string CandidateName,
    string RollNumber,
    int ScorePoints,
    int SolvedCount,
    int AccuracyPercent,
    string Status);

public sealed record LearnerContestDetailDto(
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
    string Status,
    int DurationMinutes,
    int ProblemsCount,
    int TotalPoints,
    int ParticipantsCount,
    string StartIso,
    string? EndIso,
    IReadOnlyList<string> Languages,
    IReadOnlyList<string> Domains,
    IReadOnlyList<LearnerContestSyllabusSectionDto> SyllabusSections,
    bool IsJoined,
    bool AutoIssueCertificate,
    int CompletionBenchmark,
    int TabSwitchLimit,
    bool FullScreenEnforcement,
    bool DisableClipboard,
    string ProctoringPreset,
    bool FlexibleStartWindow,
    bool GracePeriodEnabled,
    IReadOnlyList<LearnerContestProblemDto> Problems,
    bool HasSubmitted = false,
    bool IsTestCancelled = false,
    string? CancellationReason = null,
    string? PersonalDeadlineIso = null,
    IReadOnlyDictionary<string, string>? Drafts = null,
    LearnerContestScoreSummaryDto? MyScore = null,
    string Phase = "upcoming",
    bool RegistrationOpen = true,
    string StudentStatus = "not_enrolled",
    string StudentAction = "enroll");

public sealed record RunContestSampleCaseResultDto(
    string TestCaseId,
    string Title,
    bool Passed,
    string Verdict,
    int RuntimeMs,
    string? Input,
    string ExpectedOutput,
    string? ActualOutput,
    string? ErrorOutput);

public sealed record RunContestSampleResultDto(
    string Verdict,
    int PassedCount,
    int TotalCount,
    int MaxRuntimeMs,
    IReadOnlyList<RunContestSampleCaseResultDto> Cases);
