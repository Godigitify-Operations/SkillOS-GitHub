using ErrorOr;
using MediatR;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.CodeStudio.Commands.ExecuteCode;

public sealed record ExecuteCodeCommand(
    string Language,
    string SourceCode,
    IReadOnlyList<JudgeBoxTestCaseInput> TestCases,
    string? SetupSql,
    bool IgnoreTrailingWhitespace,
    bool IgnoreRowOrder) : IRequest<ErrorOr<JudgeBoxEvaluateResponse>>;
