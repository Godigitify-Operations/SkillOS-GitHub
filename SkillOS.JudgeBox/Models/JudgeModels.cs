namespace SkillOS.JudgeBox.Models;

public static class JudgeVerdict
{
    public const string Accepted = "Accepted";
    public const string WrongAnswer = "Wrong Answer";
    public const string TimeLimitExceeded = "Time Limit Exceeded";
    public const string CompilationError = "Compilation Error";
    public const string RuntimeError = "Runtime Error";
    public const string InternalError = "Internal Error";
}

public sealed record JudgeRunRequest(
    string Language,
    string SourceCode,
    string? Stdin = null,
    string? SetupSql = null,
    double? CpuTimeLimitSeconds = null,
    int? MemoryLimitKb = null);

public sealed record JudgeRunResponse(
    string Verdict,
    int StatusId,
    string StatusDescription,
    string? Stdout,
    string? Stderr,
    string? CompileOutput,
    int RuntimeMs,
    int MemoryKb);

public sealed record JudgeTestCaseInput(
    string TestCaseId,
    string? Input,
    string ExpectedOutput,
    int PointsWeight = 10,
    bool IsHidden = false);

public sealed record JudgeEvaluateRequest(
    string Language,
    string SourceCode,
    IReadOnlyList<JudgeTestCaseInput> TestCases,
    string? SetupSql = null,
    double? CpuTimeLimitSeconds = null,
    int? MemoryLimitKb = null,
    bool IgnoreTrailingWhitespace = true,
    bool IgnoreRowOrder = false);

public sealed record JudgeTestCaseResult(
    string TestCaseId,
    bool Passed,
    string Verdict,
    int RuntimeMs,
    int MemoryKb,
    string? ActualOutput,
    string? ErrorOutput,
    int PointsEarned,
    bool IsHidden);

public sealed record JudgeEvaluateResponse(
    string Verdict,
    int PassedCount,
    int TotalCount,
    int Score,
    int MaxScore,
    int MaxRuntimeMs,
    int MaxMemoryKb,
    IReadOnlyList<JudgeTestCaseResult> Results);
