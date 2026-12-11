using ErrorOr;
using MediatR;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.CodeStudio.Commands.RunCode;

public sealed record RunCodeCommand(
    string Language,
    string SourceCode,
    string? Stdin,
    string? SetupSql) : IRequest<ErrorOr<JudgeBoxRunResponse>>;
