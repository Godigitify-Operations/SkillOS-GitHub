using System.Net.Http.Json;
using Microsoft.Extensions.Options;

namespace SkillOS.Api.Services.JudgeBox;

public sealed class JudgeBoxOptions
{
    public const string SectionName = "JudgeBox";

    public string BaseUrl { get; set; } = string.Empty;
    public string InternalApiKey { get; set; } = string.Empty;
    public int TimeoutSeconds { get; set; } = 60;
}

public sealed record JudgeBoxRunRequest(
    string Language,
    string SourceCode,
    string? Stdin = null,
    string? SetupSql = null,
    double? CpuTimeLimitSeconds = null,
    int? MemoryLimitKb = null);

public sealed record JudgeBoxRunResponse(
    string Verdict,
    int StatusId,
    string StatusDescription,
    string? Stdout,
    string? Stderr,
    string? CompileOutput,
    int RuntimeMs,
    int MemoryKb);

public sealed record JudgeBoxTestCaseInput(
    string TestCaseId,
    string? Input,
    string ExpectedOutput,
    int PointsWeight,
    bool IsHidden);

public sealed record JudgeBoxEvaluateRequest(
    string Language,
    string SourceCode,
    IReadOnlyList<JudgeBoxTestCaseInput> TestCases,
    string? SetupSql = null,
    double? CpuTimeLimitSeconds = null,
    int? MemoryLimitKb = null,
    bool IgnoreTrailingWhitespace = true,
    bool IgnoreRowOrder = false);

public sealed record JudgeBoxTestCaseResult(
    string TestCaseId,
    bool Passed,
    string Verdict,
    int RuntimeMs,
    int MemoryKb,
    string? ActualOutput,
    string? ErrorOutput,
    int PointsEarned,
    bool IsHidden);

public sealed record JudgeBoxEvaluateResponse(
    string Verdict,
    int PassedCount,
    int TotalCount,
    int Score,
    int MaxScore,
    int MaxRuntimeMs,
    int MaxMemoryKb,
    IReadOnlyList<JudgeBoxTestCaseResult> Results);

public interface IJudgeBoxClient
{
    bool IsConfigured { get; }

    Task<JudgeBoxRunResponse> RunAsync(
        JudgeBoxRunRequest request,
        CancellationToken cancellationToken = default);

    Task<JudgeBoxEvaluateResponse> EvaluateAsync(
        JudgeBoxEvaluateRequest request,
        CancellationToken cancellationToken = default);
}

public sealed class JudgeBoxClient : IJudgeBoxClient
{
    private readonly HttpClient _httpClient;
    private readonly JudgeBoxOptions _options;

    public JudgeBoxClient(HttpClient httpClient, IOptions<JudgeBoxOptions> options)
    {
        _httpClient = httpClient;
        _options = options.Value;
    }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_options.BaseUrl) &&
        !string.IsNullOrWhiteSpace(_options.InternalApiKey);

    public Task<JudgeBoxRunResponse> RunAsync(
        JudgeBoxRunRequest request,
        CancellationToken cancellationToken = default) =>
        PostToJudgeBoxAsync<JudgeBoxRunRequest, JudgeBoxRunResponse>("api/judge/run", request, cancellationToken);

    public Task<JudgeBoxEvaluateResponse> EvaluateAsync(
        JudgeBoxEvaluateRequest request,
        CancellationToken cancellationToken = default) =>
        PostToJudgeBoxAsync<JudgeBoxEvaluateRequest, JudgeBoxEvaluateResponse>("api/judge/evaluate", request, cancellationToken);

    private async Task<TResponse> PostToJudgeBoxAsync<TRequest, TResponse>(
        string path,
        TRequest request,
        CancellationToken cancellationToken)
    {
        if (!IsConfigured)
        {
            throw new InvalidOperationException("JudgeBox:BaseUrl and JudgeBox:InternalApiKey must be configured.");
        }

        using var message = new HttpRequestMessage(HttpMethod.Post, path);
        message.Headers.TryAddWithoutValidation("X-JudgeBox-Key", _options.InternalApiKey);
        message.Content = JsonContent.Create(request);

        using var response = await _httpClient.SendAsync(message, cancellationToken);
        response.EnsureSuccessStatusCode();

        return await response.Content.ReadFromJsonAsync<TResponse>(cancellationToken)
            ?? throw new InvalidOperationException("Empty response from JudgeBox.");
    }
}
