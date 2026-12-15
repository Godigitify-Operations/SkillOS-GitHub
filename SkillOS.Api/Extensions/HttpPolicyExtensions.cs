using System.Security.Claims;
using System.Threading.RateLimiting;
using SkillOS.Services.Configuration;

namespace SkillOS.Api.Extensions;

public static class HttpPolicyExtensions
{
    public const string FrontendCorsPolicy = "AllowFrontend";
    public const string AuthLoginRateLimitPolicy = "auth-login";
    public const string SkillMutationRateLimitPolicy = "skill-mutation";
    public const string CodeExecutionRateLimitPolicy = "code-execution";
    public const string ProctoringChunkRateLimitPolicy = "proctoring-chunk";

    private static readonly string[] DevelopmentOrigins = ["http://localhost:3000", "http://127.0.0.1:3000"];

    /// <summary>
    /// CORS is load-bearing: skillos-web's browser code calls this API directly, including the
    /// anonymous verification endpoints. A missing origin breaks sign-in and registration with only
    /// a browser-console error. See CLAUDE.md → Deployment.
    /// </summary>
    public static IServiceCollection AddFrontendCors(this IServiceCollection services, AppConfiguration appConfig)
    {
        var origins = appConfig.Cors.AllowedOrigins.ToList();
        if (appConfig.Observability.IsDevelopment)
        {
            origins.AddRange(DevelopmentOrigins);
        }

        return services.AddCors(options => options.AddPolicy(FrontendCorsPolicy, policy => policy
            .WithOrigins(origins.Distinct(StringComparer.OrdinalIgnoreCase).ToArray())
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials()
            .SetPreflightMaxAge(TimeSpan.FromHours(24))));
    }

    public static IServiceCollection AddAuthRateLimiting(this IServiceCollection services)
    {
        return services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(AuthLoginRateLimitPolicy, httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    // Partition by peer IP. Never trust X-Forwarded-For here: a client could rotate it to dodge the limit.
                    partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 10,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));

            options.AddPolicy(SkillMutationRateLimitPolicy, httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier)
                                  ?? httpContext.Connection.RemoteIpAddress?.ToString()
                                  ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 30,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));

            options.AddPolicy(CodeExecutionRateLimitPolicy, httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier)
                                  ?? httpContext.Connection.RemoteIpAddress?.ToString()
                                  ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 20,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));

            options.AddPolicy(ProctoringChunkRateLimitPolicy, httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier)
                                  ?? httpContext.Connection.RemoteIpAddress?.ToString()
                                  ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 30,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));
        });
    }
}
