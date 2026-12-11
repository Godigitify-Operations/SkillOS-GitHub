using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using SkillOS.JudgeBox.Interfaces;
using SkillOS.JudgeBox.Models;
using SkillOS.JudgeBox.Options;
using SkillOS.JudgeBox.Services;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 4 * 1024 * 1024; // 4 MB, bounded by per-field and test-count limits below
});

builder.Services
    .AddOptions<RapidApiJudge0Options>()
    .Bind(builder.Configuration.GetSection(RapidApiJudge0Options.SectionName))
    .Validate(
        o => !string.IsNullOrWhiteSpace(o.InternalApiKey),
        "RapidApi:Judge0:InternalApiKey must be configured. JudgeBox will not start without internal API authentication.")
    .ValidateOnStart();

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("judge-api", context =>
    {
        var judgeOptions = context.RequestServices.GetRequiredService<IOptions<RapidApiJudge0Options>>().Value;
        var callerHeader = context.Request.Headers["X-JudgeBox-Caller"].ToString();
        var isContest = string.Equals(callerHeader, "contest", StringComparison.OrdinalIgnoreCase);
        var partitionKey = isContest ? "contest" : "practice";
        var permitLimit = isContest
            ? Math.Max(1, judgeOptions.ContestRateLimitPermitLimit)
            : Math.Max(1, judgeOptions.PracticeRateLimitPermitLimit);

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: partitionKey,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimit,
                Window = TimeSpan.FromSeconds(Math.Max(1, judgeOptions.RateLimitWindowSeconds)),
                QueueLimit = 0
            });
    });
});

builder.Services.AddHttpClient<IJudgeEngine, RapidApiJudge0Engine>((sp, client) =>
{
    var options = sp.GetRequiredService<IOptions<RapidApiJudge0Options>>().Value;
    var baseUrl = options.BaseUrl.TrimEnd('/') + "/";
    client.BaseAddress = new Uri(baseUrl);
    client.Timeout = TimeSpan.FromSeconds(45);
});

var app = builder.Build();

app.UseRateLimiter();

app.MapGet("/health", (IOptions<RapidApiJudge0Options> options) =>
{
    var configured = !string.IsNullOrWhiteSpace(options.Value.ApiKey);
    return Results.Ok(new
    {
        status = "Healthy",
        provider = "RapidAPI-Judge0",
        apiKeyConfigured = configured,
        supportedLanguages = Judge0LanguageMapper.SupportedLanguages.OrderBy(x => x).ToArray()
    });
});

var judgeGroup = app.MapGroup("/api/judge")
    .RequireRateLimiting("judge-api")
    .AddEndpointFilter(async (context, next) =>
    {
        var options = context.HttpContext.RequestServices
            .GetRequiredService<IOptions<RapidApiJudge0Options>>().Value;

        if (!context.HttpContext.Request.Headers.TryGetValue("X-JudgeBox-Key", out var providedKey) ||
            !FixedTimeEquals(providedKey.ToString(), options.InternalApiKey))
        {
            return Results.Unauthorized();
        }

        return await next(context);
    });

judgeGroup.MapGet("/languages", () =>
    Results.Ok(Judge0LanguageMapper.SupportedLanguages.OrderBy(x => x).ToArray()));

judgeGroup.MapPost("/run", async (
    JudgeRunRequest request,
    IJudgeEngine engine,
    CancellationToken ct) =>
{
    try
    {
        var result = await engine.RunAsync(request, ct);
        return Results.Ok(result);
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
    catch (InvalidOperationException ex)
    {
        return Results.Problem(detail: ex.Message, statusCode: StatusCodes.Status503ServiceUnavailable);
    }
    catch (HttpRequestException ex)
    {
        return Results.Problem(detail: $"Upstream Judge0 error: {ex.Message}", statusCode: StatusCodes.Status502BadGateway);
    }
    catch (TimeoutException ex)
    {
        return Results.Problem(detail: ex.Message, statusCode: StatusCodes.Status504GatewayTimeout);
    }
});

judgeGroup.MapPost("/evaluate", async (
    JudgeEvaluateRequest request,
    IJudgeEngine engine,
    CancellationToken ct) =>
{
    try
    {
        var result = await engine.EvaluateAsync(request, ct);
        return Results.Ok(result);
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
    catch (InvalidOperationException ex)
    {
        return Results.Problem(detail: ex.Message, statusCode: StatusCodes.Status503ServiceUnavailable);
    }
    catch (HttpRequestException ex)
    {
        return Results.Problem(detail: $"Upstream Judge0 error: {ex.Message}", statusCode: StatusCodes.Status502BadGateway);
    }
    catch (TimeoutException ex)
    {
        return Results.Problem(detail: ex.Message, statusCode: StatusCodes.Status504GatewayTimeout);
    }
});

app.Run();

static bool FixedTimeEquals(string a, string b)
{
    var aBytes = Encoding.UTF8.GetBytes(a);
    var bBytes = Encoding.UTF8.GetBytes(b);
    return CryptographicOperations.FixedTimeEquals(aBytes, bBytes);
}
