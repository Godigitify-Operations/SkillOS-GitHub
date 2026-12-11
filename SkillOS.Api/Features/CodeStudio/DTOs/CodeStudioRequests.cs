using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.CodeStudio.DTOs;

public sealed record RunCodeStudioRequest(
    string Language,
    string SourceCode,
    string? Stdin = null,
    string? SetupSql = null);

public sealed record ExecuteCodeStudioRequest(
    string Language,
    string SourceCode,
    IReadOnlyList<JudgeBoxTestCaseInput> TestCases,
    string? SetupSql = null,
    bool IgnoreTrailingWhitespace = true,
    bool IgnoreRowOrder = false);
