using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Commands.CreateInstituteContest;

public sealed record CreateContestProblemTestCaseItem(
    string Title,
    string? Input,
    string ExpectedOutput,
    bool IsHidden = false,
    int PointsWeight = 10);

public sealed record CreateContestProblemItem(
    string Code,
    string Title,
    string Difficulty,
    int Points,
    int TestCasesCount,
    int HiddenCasesCount,
    List<string>? Tags,
    string? SetupSql = null,
    List<CreateContestProblemTestCaseItem>? TestCases = null,
    string? Description = null,
    Dictionary<string, string>? RunnerTemplateOverrides = null,
    ProblemFunctionSignatureDto? FunctionSignature = null);

public sealed record CreateInstituteContestCommand : IRequest<ErrorOr<InstituteContestDto>>
{
    public string Slug { get; init; } = string.Empty;
    public string Code { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string? Subtitle { get; init; }
    public string? SeriesName { get; init; }
    public string? Guidelines { get; init; }

    public string Category { get; init; } = "sprint";
    public string CompetencyTier { get; init; } = "Intermediate";
    public string Scope { get; init; } = "private";
    public List<string> Domains { get; init; } = new();
    public List<string> Environments { get; init; } = new();

    public List<Guid> CohortIds { get; init; } = new();
    public Guid? UniversityId { get; init; }
    public Guid? ProgrammeCourseId { get; init; }
    public string? LinkedCourseLabel { get; init; }

    public string Status { get; init; } = "draft";
    public DateTime StartAtUtc { get; init; }
    public DateTime? EndAtUtc { get; init; }
    public bool FlexibleStartWindow { get; init; }
    public int DurationMinutes { get; init; } = 90;
    public string SessionType { get; init; } = "timed";
    public bool GracePeriodEnabled { get; init; }

    public List<string> Languages { get; init; } = new();
    public bool FullScreenEnforcement { get; init; }
    public bool TabSwitchMonitor { get; init; }
    public int TabSwitchLimit { get; init; }
    public bool AiPlagiarismScan { get; init; }
    public bool ClipboardLock { get; init; }
    public bool PartialCreditEvaluation { get; init; }

    public string ScoringStyle { get; init; } = "icpc";
    public string ScoringModel { get; init; } = "icpc";
    public bool RealTimeLeaderboard { get; init; } = true;
    public int FreezeLeaderboardMinutes { get; init; }
    public bool AnonymousHandles { get; init; }
    public bool AutoIssueCertificate { get; init; }
    public int CompletionBenchmark { get; init; } = 60;
    public bool VirtualReplay { get; init; } = true;

    public List<CreateContestProblemItem> Problems { get; init; } = new();
}
