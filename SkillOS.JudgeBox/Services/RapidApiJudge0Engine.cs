using System.Globalization;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Options;
using SkillOS.JudgeBox.Interfaces;
using SkillOS.JudgeBox.Models;
using SkillOS.JudgeBox.Options;

namespace SkillOS.JudgeBox.Services;

public sealed class RapidApiJudge0Engine : IJudgeEngine
{
    private readonly HttpClient _httpClient;
    private readonly RapidApiJudge0Options _options;
    private readonly ILogger<RapidApiJudge0Engine> _logger;

    public RapidApiJudge0Engine(
        HttpClient httpClient,
        IOptions<RapidApiJudge0Options> options,
        ILogger<RapidApiJudge0Engine> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<JudgeRunResponse> RunAsync(
        JudgeRunRequest request,
        CancellationToken cancellationToken = default)
    {
        EnsureConfigured();

        var (cpuLimit, memoryLimit) = ValidateCommonInputs(
            request.Language,
            request.SourceCode,
            request.SetupSql,
            request.CpuTimeLimitSeconds,
            request.MemoryLimitKb,
            out var languageId);

        if (request.Stdin is not null && request.Stdin.Length > _options.MaxStdinLength)
        {
            throw new ArgumentException($"Stdin exceeds maximum length of {_options.MaxStdinLength} characters.", nameof(request));
        }

        var effectiveSource = PrepareSourceCode(request.Language, request.SourceCode, request.SetupSql);
        var payload = new Judge0SubmissionRequest(
            LanguageId: languageId,
            SourceCode: EncodeBase64(effectiveSource)!,
            Stdin: EncodeBase64(request.Stdin),
            ExpectedOutput: null,
            CpuTimeLimit: cpuLimit,
            MemoryLimit: memoryLimit);

        using var response = await SendAsync(
            HttpMethod.Post,
            "submissions?base64_encoded=true&wait=true",
            payload,
            cancellationToken);

        var result = await response.Content.ReadFromJsonAsync<Judge0SubmissionResponse>(cancellationToken)
            ?? throw new InvalidOperationException("Empty response from Judge0.");

        if (IsInProgress(result.Status?.Id) && !string.IsNullOrWhiteSpace(result.Token))
        {
            result = await PollSingleAsync(result.Token, cancellationToken);
        }

        return ToRunResponse(result);
    }

    public async Task<JudgeEvaluateResponse> EvaluateAsync(
        JudgeEvaluateRequest request,
        CancellationToken cancellationToken = default)
    {
        EnsureConfigured();

        var (cpuLimit, memoryLimit) = ValidateCommonInputs(
            request.Language,
            request.SourceCode,
            request.SetupSql,
            request.CpuTimeLimitSeconds,
            request.MemoryLimitKb,
            out var languageId);

        if (request.TestCases is null || request.TestCases.Count == 0)
        {
            throw new ArgumentException("At least one test case is required.", nameof(request));
        }

        if (request.TestCases.Count > _options.MaxTestCasesPerRequest)
        {
            throw new ArgumentException(
                $"TestCases count ({request.TestCases.Count}) exceeds maximum of {_options.MaxTestCasesPerRequest}.",
                nameof(request));
        }

        long totalPointsWeight = 0;
        foreach (var tc in request.TestCases)
        {
            if (tc.PointsWeight < 0)
            {
                throw new ArgumentException(
                    $"TestCase '{tc.TestCaseId}' PointsWeight cannot be negative.",
                    nameof(request));
            }
            totalPointsWeight += tc.PointsWeight;
            if (totalPointsWeight > _options.MaxTotalPointsWeight)
            {
                throw new ArgumentException(
                    $"Total PointsWeight exceeds maximum of {_options.MaxTotalPointsWeight}.",
                    nameof(request));
            }

            if (tc.Input is not null && tc.Input.Length > _options.MaxTestCaseTextLength)
            {
                throw new ArgumentException(
                    $"TestCase '{tc.TestCaseId}' input exceeds maximum length of {_options.MaxTestCaseTextLength} characters.",
                    nameof(request));
            }
            if (tc.ExpectedOutput is not null && tc.ExpectedOutput.Length > _options.MaxTestCaseTextLength)
            {
                throw new ArgumentException(
                    $"TestCase '{tc.TestCaseId}' expected output exceeds maximum length of {_options.MaxTestCaseTextLength} characters.",
                    nameof(request));
            }
        }

        var effectiveSource = PrepareSourceCode(request.Language, request.SourceCode, request.SetupSql);
        var encodedSource = EncodeBase64(effectiveSource)!;
        var batchSize = Math.Clamp(_options.MaxBatchSize, 1, 20);

        var allJudgeResults = new List<Judge0SubmissionResponse>(request.TestCases.Count);

        foreach (var chunk in request.TestCases.Chunk(batchSize))
        {
            var batchPayload = new Judge0BatchRequest(
                chunk.Select(tc => new Judge0SubmissionRequest(
                    LanguageId: languageId,
                    SourceCode: encodedSource,
                    Stdin: EncodeBase64(tc.Input),
                    ExpectedOutput: null,
                    CpuTimeLimit: cpuLimit,
                    MemoryLimit: memoryLimit)).ToArray());

            using var createResp = await SendAsync(
                HttpMethod.Post,
                "submissions/batch?base64_encoded=true",
                batchPayload,
                cancellationToken);

            var tokens = await createResp.Content.ReadFromJsonAsync<Judge0TokenResponse[]>(cancellationToken)
                ?? throw new InvalidOperationException("Empty batch token response from Judge0.");

            var tokenList = tokens
                .Select(t => t.Token)
                .Where(t => !string.IsNullOrWhiteSpace(t))
                .ToArray();

            if (tokenList.Length != chunk.Length)
            {
                throw new InvalidOperationException(
                    $"Judge0 returned {tokenList.Length} tokens for {chunk.Length} test cases.");
            }

            var batchResults = await PollBatchAsync(tokenList, cancellationToken);
            allJudgeResults.AddRange(batchResults);
        }

        var caseResults = new List<JudgeTestCaseResult>(request.TestCases.Count);
        var passedCount = 0;
        var score = 0;
        var maxScore = 0;
        var maxRuntimeMs = 0;
        var maxMemoryKb = 0;
        var overallVerdict = JudgeVerdict.Accepted;

        for (var i = 0; i < request.TestCases.Count; i++)
        {
            var tc = request.TestCases[i];
            var jr = allJudgeResults[i];
            var run = ToRunResponse(jr);

            maxScore += tc.PointsWeight;
            maxRuntimeMs = Math.Max(maxRuntimeMs, run.RuntimeMs);
            maxMemoryKb = Math.Max(maxMemoryKb, run.MemoryKb);

            var caseVerdict = run.Verdict;
            var passed = false;

            if (caseVerdict == JudgeVerdict.Accepted)
            {
                passed = OutputNormalizer.AreEqual(
                    run.Stdout,
                    tc.ExpectedOutput,
                    request.IgnoreTrailingWhitespace,
                    request.IgnoreRowOrder);

                if (!passed)
                {
                    caseVerdict = JudgeVerdict.WrongAnswer;
                }
            }

            if (passed)
            {
                passedCount++;
                score += tc.PointsWeight;
            }
            else if (overallVerdict == JudgeVerdict.Accepted)
            {
                overallVerdict = caseVerdict;
            }

            var errorOutput = !string.IsNullOrEmpty(run.CompileOutput)
                ? run.CompileOutput
                : run.Stderr;

            caseResults.Add(new JudgeTestCaseResult(
                TestCaseId: tc.TestCaseId,
                Passed: passed,
                Verdict: caseVerdict,
                RuntimeMs: run.RuntimeMs,
                MemoryKb: run.MemoryKb,
                ActualOutput: tc.IsHidden ? null : run.Stdout,
                ErrorOutput: tc.IsHidden ? null : errorOutput,
                PointsEarned: passed ? tc.PointsWeight : 0,
                IsHidden: tc.IsHidden));
        }

        return new JudgeEvaluateResponse(
            Verdict: overallVerdict,
            PassedCount: passedCount,
            TotalCount: request.TestCases.Count,
            Score: score,
            MaxScore: maxScore,
            MaxRuntimeMs: maxRuntimeMs,
            MaxMemoryKb: maxMemoryKb,
            Results: caseResults);
    }

    private async Task<Judge0SubmissionResponse> PollSingleAsync(
        string token,
        CancellationToken cancellationToken)
    {
        for (var attempt = 0; attempt < _options.MaxPollAttempts; attempt++)
        {
            await Task.Delay(_options.PollIntervalMs, cancellationToken);

            using var resp = await SendAsync(
                HttpMethod.Get,
                $"submissions/{Uri.EscapeDataString(token)}?base64_encoded=true",
                body: null,
                cancellationToken);

            var result = await resp.Content.ReadFromJsonAsync<Judge0SubmissionResponse>(cancellationToken)
                ?? throw new InvalidOperationException("Empty poll response from Judge0.");

            if (!IsInProgress(result.Status?.Id))
            {
                return result;
            }
        }

        throw new TimeoutException($"Timed out waiting for Judge0 submission '{token}'.");
    }

    private async Task<Judge0SubmissionResponse[]> PollBatchAsync(
        string[] tokens,
        CancellationToken cancellationToken)
    {
        var joinedTokens = string.Join(',', tokens.Select(Uri.EscapeDataString));

        for (var attempt = 0; attempt < _options.MaxPollAttempts; attempt++)
        {
            await Task.Delay(_options.PollIntervalMs, cancellationToken);

            using var resp = await SendAsync(
                HttpMethod.Get,
                $"submissions/batch?tokens={joinedTokens}&base64_encoded=true",
                body: null,
                cancellationToken);

            var batch = await resp.Content.ReadFromJsonAsync<Judge0BatchPollResponse>(cancellationToken)
                ?? throw new InvalidOperationException("Empty batch poll response from Judge0.");

            if (batch.Submissions is not null &&
                batch.Submissions.Length == tokens.Length &&
                batch.Submissions.All(s => !IsInProgress(s.Status?.Id)))
            {
                return batch.Submissions;
            }
        }

        throw new TimeoutException("Timed out waiting for Judge0 batch submissions.");
    }

    private async Task<HttpResponseMessage> SendAsync(
        HttpMethod method,
        string relativeUri,
        object? body,
        CancellationToken cancellationToken)
    {
        using var message = new HttpRequestMessage(method, relativeUri);
        message.Headers.TryAddWithoutValidation("X-RapidAPI-Key", _options.ApiKey);
        message.Headers.TryAddWithoutValidation("X-RapidAPI-Host", _options.Host);

        if (body is not null)
        {
            message.Content = JsonContent.Create(body);
        }

        var response = await _httpClient.SendAsync(message, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            var detail = await response.Content.ReadAsStringAsync(cancellationToken);
            _logger.LogWarning(
                "Judge0 API returned {StatusCode} for {Uri}: {Detail}",
                (int)response.StatusCode,
                relativeUri,
                detail);
            response.EnsureSuccessStatusCode();
        }

        return response;
    }

    private void EnsureConfigured()
    {
        if (string.IsNullOrWhiteSpace(_options.ApiKey))
        {
            throw new InvalidOperationException(
                "RapidApi:Judge0:ApiKey is not configured. Set it via user-secrets, environment variables, or Key Vault.");
        }
    }

    private (double CpuLimit, int MemoryLimit) ValidateCommonInputs(
        string language,
        string sourceCode,
        string? setupSql,
        double? requestedCpuSeconds,
        int? requestedMemoryKb,
        out int languageId)
    {
        if (string.IsNullOrWhiteSpace(sourceCode))
        {
            throw new ArgumentException("SourceCode is required.");
        }

        if (sourceCode.Length > _options.MaxSourceCodeLength)
        {
            throw new ArgumentException($"SourceCode exceeds maximum length of {_options.MaxSourceCodeLength} characters.");
        }

        if (setupSql is not null && setupSql.Length > _options.MaxSetupSqlLength)
        {
            throw new ArgumentException($"SetupSql exceeds maximum length of {_options.MaxSetupSqlLength} characters.");
        }

        if (!Judge0LanguageMapper.TryGetLanguageId(language, out languageId))
        {
            throw new ArgumentException($"Unsupported language '{language}'.");
        }

        var cpuLimit = requestedCpuSeconds ?? _options.DefaultCpuTimeLimitSeconds;
        if (cpuLimit < 0.5 || cpuLimit > _options.MaxCpuTimeLimitSeconds)
        {
            throw new ArgumentException(
                $"CpuTimeLimitSeconds must be between 0.5 and {_options.MaxCpuTimeLimitSeconds}.");
        }

        var memoryLimit = requestedMemoryKb ?? _options.DefaultMemoryLimitKb;
        if (memoryLimit < 16000 || memoryLimit > _options.MaxMemoryLimitKb)
        {
            throw new ArgumentException(
                $"MemoryLimitKb must be between 16000 and {_options.MaxMemoryLimitKb}.");
        }

        return (cpuLimit, memoryLimit);
    }

    private static string PrepareSourceCode(string language, string sourceCode, string? setupSql)
    {
        if (Judge0LanguageMapper.IsSql(language) && !string.IsNullOrWhiteSpace(setupSql))
        {
            return $"{setupSql.TrimEnd()}\n{sourceCode}";
        }

        return sourceCode;
    }

    private static bool IsInProgress(int? statusId) => statusId is null or 1 or 2;

    private static JudgeRunResponse ToRunResponse(Judge0SubmissionResponse response)
    {
        var statusId = response.Status?.Id ?? 13;
        var statusDesc = response.Status?.Description ?? "Internal Error";
        var verdict = MapVerdict(statusId);
        var runtimeMs = ParseRuntimeMs(response.Time);
        var memoryKb = response.Memory ?? 0;

        return new JudgeRunResponse(
            Verdict: verdict,
            StatusId: statusId,
            StatusDescription: statusDesc,
            Stdout: DecodeBase64(response.Stdout),
            Stderr: DecodeBase64(response.Stderr),
            CompileOutput: DecodeBase64(response.CompileOutput),
            RuntimeMs: runtimeMs,
            MemoryKb: memoryKb);
    }

    private static string MapVerdict(int statusId) => statusId switch
    {
        3 => JudgeVerdict.Accepted,
        4 => JudgeVerdict.WrongAnswer,
        5 => JudgeVerdict.TimeLimitExceeded,
        6 => JudgeVerdict.CompilationError,
        >= 7 and <= 12 => JudgeVerdict.RuntimeError,
        _ => JudgeVerdict.InternalError,
    };

    private static int ParseRuntimeMs(string? timeSeconds)
    {
        if (double.TryParse(timeSeconds, NumberStyles.Float, CultureInfo.InvariantCulture, out var seconds))
        {
            return (int)Math.Round(seconds * 1000, MidpointRounding.AwayFromZero);
        }

        return 0;
    }

    private static string? EncodeBase64(string? value)
    {
        if (value is null)
        {
            return null;
        }

        return Convert.ToBase64String(Encoding.UTF8.GetBytes(value));
    }

    private static string? DecodeBase64(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        try
        {
            var bytes = Convert.FromBase64String(value.Trim());
            return Encoding.UTF8.GetString(bytes);
        }
        catch (FormatException)
        {
            return value;
        }
    }

    private sealed record Judge0SubmissionRequest(
        [property: JsonPropertyName("language_id")] int LanguageId,
        [property: JsonPropertyName("source_code")] string SourceCode,
        [property: JsonPropertyName("stdin")] string? Stdin,
        [property: JsonPropertyName("expected_output")] string? ExpectedOutput,
        [property: JsonPropertyName("cpu_time_limit")] double CpuTimeLimit,
        [property: JsonPropertyName("memory_limit")] int MemoryLimit);

    private sealed record Judge0BatchRequest(
        [property: JsonPropertyName("submissions")] Judge0SubmissionRequest[] Submissions);

    private sealed record Judge0TokenResponse(
        [property: JsonPropertyName("token")] string Token);

    private sealed record Judge0BatchPollResponse(
        [property: JsonPropertyName("submissions")] Judge0SubmissionResponse[]? Submissions);

    private sealed record Judge0SubmissionResponse(
        [property: JsonPropertyName("token")] string? Token,
        [property: JsonPropertyName("stdout")] string? Stdout,
        [property: JsonPropertyName("stderr")] string? Stderr,
        [property: JsonPropertyName("compile_output")] string? CompileOutput,
        [property: JsonPropertyName("time")] string? Time,
        [property: JsonPropertyName("memory")] int? Memory,
        [property: JsonPropertyName("status")] Judge0Status? Status);

    private sealed record Judge0Status(
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("description")] string? Description);
}
