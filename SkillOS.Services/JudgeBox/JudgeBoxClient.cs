using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;

namespace SkillOS.Services.JudgeBox;

public sealed class JudgeBoxOptions
{
    public const string SectionName = "JudgeBox";

    public string BaseUrl { get; set; } = string.Empty;
    public string InternalApiKey { get; set; } = string.Empty;

    /// <summary>
    /// Contest auto-judging is disabled by default so production does not send hidden test cases
    /// to a stopgap third-party judge until the private JudgeBox/Judge0 deployment is in place.
    /// </summary>
    public bool ContestAutoJudgingEnabled { get; set; }

    public int MaxTestCasesPerRequest { get; set; } = 50;
    public int MaxBatchSize { get; set; } = 20;
    public int MaxPollAttempts { get; set; } = 30;
    public int PollIntervalMs { get; set; } = 500;

    /// <summary>
    /// Optional explicit HTTP timeout in seconds. When 0 or negative, derived from
    /// chunk count * (MaxPollAttempts * PollIntervalMs) + latency buffer.
    /// </summary>
    public int TimeoutSeconds { get; set; }

    public double DefaultCpuTimeLimitSeconds { get; set; } = 5.0;
    public int DefaultMemoryLimitKb { get; set; } = 128000;

    public TimeSpan ResolveHttpTimeout()
    {
        if (TimeoutSeconds > 0)
        {
            return TimeSpan.FromSeconds(Math.Clamp(TimeoutSeconds, 5, 300));
        }

        var batchSize = Math.Clamp(MaxBatchSize, 1, 20);
        var chunks = Math.Max(1, (int)Math.Ceiling(Math.Max(1, MaxTestCasesPerRequest) / (double)batchSize));
        var pollingSecondsPerChunk = Math.Max(1, MaxPollAttempts) * Math.Max(50, PollIntervalMs) / 1000.0;
        var derivedSeconds = (int)Math.Ceiling(chunks * pollingSecondsPerChunk) + 45;
        return TimeSpan.FromSeconds(Math.Clamp(derivedSeconds, 30, 300));
    }
}

public static class JudgeBoxCaller
{
    public const string Practice = "practice";
    public const string Contest = "contest";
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

public sealed class JudgeBoxException : Exception
{
    public HttpStatusCode? StatusCode { get; }
    public bool IsTimeout { get; }

    public JudgeBoxException(
        string message,
        HttpStatusCode? statusCode = null,
        bool isTimeout = false,
        Exception? innerException = null)
        : base(message, innerException)
    {
        StatusCode = statusCode;
        IsTimeout = isTimeout;
    }
}

public interface IJudgeBoxClient
{
    bool IsConfigured { get; }
    bool IsContestAutoJudgingEnabled { get; }

    Task<JudgeBoxRunResponse> RunAsync(
        JudgeBoxRunRequest request,
        string caller = JudgeBoxCaller.Practice,
        CancellationToken cancellationToken = default);

    Task<JudgeBoxEvaluateResponse> EvaluateAsync(
        JudgeBoxEvaluateRequest request,
        string caller = JudgeBoxCaller.Practice,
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

    public bool IsContestAutoJudgingEnabled =>
        IsConfigured && _options.ContestAutoJudgingEnabled;

    public Task<JudgeBoxRunResponse> RunAsync(
        JudgeBoxRunRequest request,
        string caller = JudgeBoxCaller.Practice,
        CancellationToken cancellationToken = default) =>
        PostToJudgeBoxAsync<JudgeBoxRunRequest, JudgeBoxRunResponse>("api/judge/run", request, caller, cancellationToken);

    public Task<JudgeBoxEvaluateResponse> EvaluateAsync(
        JudgeBoxEvaluateRequest request,
        string caller = JudgeBoxCaller.Practice,
        CancellationToken cancellationToken = default) =>
        PostToJudgeBoxAsync<JudgeBoxEvaluateRequest, JudgeBoxEvaluateResponse>("api/judge/evaluate", request, caller, cancellationToken);

    private async Task<TResponse> PostToJudgeBoxAsync<TRequest, TResponse>(
        string path,
        TRequest request,
        string caller,
        CancellationToken cancellationToken)
    {
        if (!IsConfigured)
        {
            throw new InvalidOperationException("JudgeBox:BaseUrl and JudgeBox:InternalApiKey must be configured.");
        }

        using var message = new HttpRequestMessage(HttpMethod.Post, path);
        message.Headers.TryAddWithoutValidation("X-JudgeBox-Key", _options.InternalApiKey);
        message.Headers.TryAddWithoutValidation("X-JudgeBox-Caller", string.IsNullOrWhiteSpace(caller) ? JudgeBoxCaller.Practice : caller);
        message.Content = JsonContent.Create(request);

        HttpResponseMessage response;
        try
        {
            response = await _httpClient.SendAsync(message, cancellationToken);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            throw new JudgeBoxException("JudgeBox request timed out.", HttpStatusCode.GatewayTimeout, isTimeout: true, ex);
        }
        catch (HttpRequestException ex)
        {
            throw new JudgeBoxException("JudgeBox request failed.", ex.StatusCode, isTimeout: false, ex);
        }

        using (response)
        {
            if (!response.IsSuccessStatusCode)
            {
                throw new JudgeBoxException(
                    $"JudgeBox returned status {(int)response.StatusCode}.",
                    response.StatusCode,
                    isTimeout: response.StatusCode == HttpStatusCode.GatewayTimeout);
            }

            return await response.Content.ReadFromJsonAsync<TResponse>(cancellationToken)
                ?? throw new JudgeBoxException("Empty response from JudgeBox.", HttpStatusCode.BadGateway);
        }
    }
}
