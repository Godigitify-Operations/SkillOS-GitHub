using SkillOS.JudgeBox.Models;

namespace SkillOS.JudgeBox.Interfaces;

/// <summary>
/// Abstraction over a code execution engine (e.g., RapidAPI Judge0, self-hosted Judge0).
/// </summary>
public interface IJudgeEngine
{
    Task<JudgeRunResponse> RunAsync(
        JudgeRunRequest request,
        CancellationToken cancellationToken = default);

    Task<JudgeEvaluateResponse> EvaluateAsync(
        JudgeEvaluateRequest request,
        CancellationToken cancellationToken = default);
}
