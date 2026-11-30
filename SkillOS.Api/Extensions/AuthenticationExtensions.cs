using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Refit;
using SkillOS.Services.Configuration;
using SkillOS.Services.ExternalAuth.Interfaces;

namespace SkillOS.Api.Extensions;

public static class AuthenticationExtensions
{
    /// <summary>
    /// JWT bearer validation with the same key <see cref="Utilities.JwtTokenGenerator"/> signs with.
    /// </summary>
    public static IServiceCollection AddJwtAuthentication(this IServiceCollection services, AppConfiguration appConfig)
    {
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    RequireSignedTokens = true,
                    RequireExpirationTime = true,
                    ValidIssuer = appConfig.Jwt.Issuer,
                    ValidAudience = appConfig.Jwt.Audience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(appConfig.Jwt.SecretKey)),
                    ClockSkew = TimeSpan.Zero
                };

                options.Events = new JwtBearerEvents
                {
                    // The message names the validation rule that failed.
                    OnAuthenticationFailed = context =>
                    {
                        JwtLog(context.HttpContext).LogWarning(
                            "JWT_BEARER [AuthenticationFailed]: {ExceptionType} — {Message} — {Method} {Path}",
                            context.Exception.GetType().Name, context.Exception.Message,
                            context.Request.Method, context.Request.Path);
                        return Task.CompletedTask;
                    },
                    OnTokenValidated = context =>
                    {
                        JwtLog(context.HttpContext).LogDebug(
                            "JWT_BEARER [TokenValidated]: Sub={Sub} — {Method} {Path}",
                            context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "(none)",
                            context.Request.Method, context.Request.Path);
                        return Task.CompletedTask;
                    },
                    OnChallenge = context =>
                    {
                        JwtLog(context.HttpContext).LogWarning(
                            "JWT_BEARER [Challenge]: Error={Error} ErrorDescription={Desc} — {Method} {Path}",
                            context.Error ?? "(none)", context.ErrorDescription ?? "(none)",
                            context.Request.Method, context.Request.Path);
                        return Task.CompletedTask;
                    }
                };
            });

        services.AddAuthorization();
        return services;
    }

    /// <summary>
    /// Google's token endpoint via Refit. AddRefitGeneratedClient, not AddRefitClient: the plain one
    /// needs the reflection request builder package (not referenced), builds fine, and throws
    /// NotSupportedException on the first Google sign-in.
    /// </summary>
    public static IServiceCollection AddGoogleTokenClient(this IServiceCollection services)
    {
        services
            .AddRefitGeneratedClient<IGoogleTokenApi>()
            .ConfigureHttpClient(client => client.BaseAddress = new Uri(IGoogleTokenApi.BaseAddress));
        return services;
    }

    public static IServiceCollection AddGitHubTokenClient(this IServiceCollection services)
    {
        services
            .AddRefitGeneratedClient<IGitHubTokenApi>()
            .ConfigureHttpClient(client => client.BaseAddress = new Uri(IGitHubTokenApi.BaseAddress));

        services
            .AddRefitGeneratedClient<IGitHubUserApi>()
            .ConfigureHttpClient(client => client.BaseAddress = new Uri(IGitHubUserApi.BaseAddress));

        services.AddScoped<SkillOS.Api.Features.Auth.Shared.IExternalAuthCompletionService, SkillOS.Api.Features.Auth.Shared.ExternalAuthCompletionService>();

        return services;
    }

    public static void LogJwtConfiguration(this WebApplication app, AppConfiguration appConfig)
    {
        app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Startup").LogInformation(
            "JWT STARTUP ─ Environment={Env} | Issuer={Issuer} | Audience={Audience} | " +
            "TokenExpiry={Expiry}min | RefreshExpiry={Refresh}h",
            app.Environment.EnvironmentName,
            appConfig.Jwt.Issuer, appConfig.Jwt.Audience,
            appConfig.Jwt.TokenExpirationMinutes,
            appConfig.Jwt.RefreshTokenExpirationInHours);
    }

    private static ILogger JwtLog(HttpContext httpContext) =>
        httpContext.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("JWT");
}
