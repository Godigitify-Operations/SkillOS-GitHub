using FastEndpoints;
using FastEndpoints.Swagger;
using SkillOS.Domain.Events;
using SkillOS.Persistance;
using System.Reflection;
using Mapster;
using SkillOS.Api.Middleware;
using Microsoft.EntityFrameworkCore;
using FluentValidation;
using SkillOS.Api.Utilities;
using Serilog;
using SkillOS.Api.Extensions;
using SkillOS.Api.EventHandlers;
using SkillOS.Background.Executor;
using SkillOS.Background.Extensions;
using SkillOS.Api.PreProcessors;
using SkillOS.Api.Attributes;
using SkillOS.Api.Serialization;
using SkillOS.Api.Shared.Response;
using System.Net;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;
using SkillOS.Services.Configuration;
using SkillOS.Services.ExternalAuth.Interfaces;
using Refit;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder();

builder.Configuration.AddJsonFile("secrets.json", optional: true, reloadOnChange: false);

// Bind every setting once; nothing below reads builder.Configuration again. Validate() fails
// startup when a required value is missing.
var appConfig = AppConfiguration.Initialize(builder.Configuration);
appConfig.Validate();

builder.Services.AddSingleton(appConfig);

// One key for both signing (JwtTokenGenerator) and validation (AddJwtBearer).
JwtTokenGenerator.Initialize(appConfig);

builder.Host.ConfigureSerilog(appConfig);

TypeAdapterConfig.GlobalSettings.Scan(Assembly.GetExecutingAssembly());

builder.Services.AddMediatRWithBehaviors();

builder.Services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());

builder.Services.ConfigureLocalization();

builder.Services.AddScoped<IDomainEventEnqueuer, SchedularDomainEventEnqueuer>();

builder.Services.AddExecutorRegistrations();

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(appConfig.ConnectionStrings.DefaultConnection, npgsql =>
        npgsql.ConfigureDataSource(dataSource => dataSource.EnableDynamicJson())));

builder.Services.AddRepositoriesWithScrutorAndLoggingProxy();

builder.Services.AddUtilityServices();

// Google's token endpoint via Refit and IHttpClientFactory. AddRefitGeneratedClient, not
// AddRefitClient: the plain one needs the reflection request builder package (not referenced),
// builds fine, and throws NotSupportedException on the first Google sign-in.
builder.Services
    .AddRefitGeneratedClient<IGoogleTokenApi>()
    .ConfigureHttpClient(client => client.BaseAddress = new Uri(IGoogleTokenApi.BaseAddress));

builder.Services.AddServicesWithScrutorAndLoggingProxy();

builder.Services.AddEndpointsApiExplorer();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(appConfig.Jwt.SecretKey));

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
            IssuerSigningKey = key,
            ClockSkew = TimeSpan.Zero
        };

        options.Events = new JwtBearerEvents
        {
            // Fires when token validation fails; the message names the rule that failed.
            OnAuthenticationFailed = context =>
            {
                var log = context.HttpContext.RequestServices
                    .GetRequiredService<ILoggerFactory>().CreateLogger("JWT");

                log.LogWarning(
                    "JWT_BEARER [AuthenticationFailed]: {ExceptionType} — {Message} — {Method} {Path}",
                    context.Exception.GetType().Name,
                    context.Exception.Message,
                    context.Request.Method,
                    context.Request.Path);

                return Task.CompletedTask;
            },

            OnTokenValidated = context =>
            {
                var log = context.HttpContext.RequestServices
                    .GetRequiredService<ILoggerFactory>().CreateLogger("JWT");

                var sub   = context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "(none)";
                var roles = context.Principal?.FindAll(ClaimTypes.Role).Select(c => c.Value);

                log.LogDebug(
                    "JWT_BEARER [TokenValidated]: Sub={Sub} Roles=[{Roles}] — {Method} {Path}",
                    sub, string.Join(",", roles ?? []),
                    context.Request.Method, context.Request.Path);

                return Task.CompletedTask;
            },

            OnChallenge = context =>
            {
                var log = context.HttpContext.RequestServices
                    .GetRequiredService<ILoggerFactory>().CreateLogger("JWT");

                log.LogWarning(
                    "JWT_BEARER [Challenge]: Error={Error} ErrorDescription={Desc} — {Method} {Path}",
                    context.Error            ?? "(none)",
                    context.ErrorDescription ?? "(none)",
                    context.Request.Method,
                    context.Request.Path);

                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization();

// CORS is load-bearing: skillos-web's browser code calls this API directly, including the
// anonymous verification endpoints. A missing origin breaks sign-in and registration with only a
// browser-console error. See CLAUDE.md → Deployment.
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        var origins = appConfig.Cors.AllowedOrigins.ToList();
        if (appConfig.Observability.IsDevelopment)
        {
            if (!origins.Contains("http://localhost:3000", StringComparer.OrdinalIgnoreCase))
            {
                origins.Add("http://localhost:3000");
            }
            if (!origins.Contains("http://127.0.0.1:3000", StringComparer.OrdinalIgnoreCase))
            {
                origins.Add("http://127.0.0.1:3000");
            }
        }

        policy.WithOrigins(origins.ToArray())
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials()
              .SetPreflightMaxAge(TimeSpan.FromHours(24));
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth-login", httpContext =>
    {
        // Partition by peer IP. Never trust X-Forwarded-For here: a client could rotate it to dodge the limit.
        var clientIp = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: clientIp,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            });
    });
});

builder.Services.AddFastEndpoints(o =>
{
    o.IncludeAbstractValidators = true;
    o.Assemblies = new[] { Assembly.GetExecutingAssembly() };
});

builder.Services.SwaggerDocument(o => o.AutoTagPathSegmentIndex = 0);

builder.Services.AddHangfireConfiguration(appConfig.ConnectionStrings.DefaultConnection);
builder.Services.AddHangfireWorkerServer();
builder.Services.AddHangfireBackgroundServices();

var app = builder.Build();

// Startup check: the signing and validating key previews must match, or every request is 401.
{
    var startupLog = app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Startup");

    var generatorKeyPreview = JwtTokenGenerator.KeyPreview;

    var bearerKeyPreview = appConfig.Jwt.SecretKey.Length >= 8
        ? $"{appConfig.Jwt.SecretKey[..8]}... ({appConfig.Jwt.SecretKey.Length} chars)"
        : "(key too short)";

    var keysMatch = generatorKeyPreview == bearerKeyPreview;

    startupLog.LogInformation(
        "JWT STARTUP ─ Environment={Env} | Issuer={Issuer} | Audience={Audience} | " +
        "TokenExpiry={Expiry}min | RefreshExpiry={Refresh}h",
        app.Environment.EnvironmentName,
        appConfig.Jwt.Issuer, appConfig.Jwt.Audience,
        appConfig.Jwt.TokenExpirationMinutes,
        appConfig.Jwt.RefreshTokenExpirationInHours);

    if (!keysMatch)
        startupLog.LogCritical(
            "JWT KEY MISMATCH DETECTED AT STARTUP. Token signing and validation use different keys. " +
            "All authenticated requests will return 401. " +
            "Check for a secrets.json or JwtSettings__SecretKey environment variable that overrides one side.");
}

app.UseMiddleware<GlobalExceptionHandlingMiddleware>();

app.UseRequestLocalization();

using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    context.Database.Migrate();
}

app.UseRouting();

// CORS after UseRouting, before authentication.
app.UseCors("AllowFrontend");

app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.UseFastEndpoints(c =>
{
    // DateTimes are UTC in and 'Z'-suffixed out.
    c.Serializer.Options.Converters.Add(new UtcDateTimeJsonConverter());
    c.Serializer.Options.Converters.Add(new UtcNullableDateTimeJsonConverter());

    // Validation failures short-circuit before ResponseHandler; normalize them to the one error envelope.
    c.Errors.ResponseBuilder = (failures, _, statusCode) =>
        ValidationErrorResponseBuilder.Build(failures, statusCode);

    c.Versioning.Prefix = "v";
    c.Versioning.DefaultVersion = 0;
    c.Versioning.PrependToRoute = false;
    c.Endpoints.ShortNames = true;
    c.Endpoints.Configurator = ep =>
    {
        var hasSkillOSAccess = ep.EndpointAttributes?.Any(a => a is SkillOSAccessAttribute) == true;
        if (!hasSkillOSAccess)
        {
            ep.AllowAnonymous();
        }

        // The preprocessor's 401/403 short-circuits aren't in any Results<> union, so declare them for Swagger here.
        var isProtected = hasSkillOSAccess
            || ep.EndpointAttributes?.Any(a => a is SkillOSAuthenticatedAttribute) == true;
        if (isProtected)
        {
            ep.Description(b => b
                .Produces<ApiErrorResponse>(StatusCodes.Status401Unauthorized, "application/json")
                .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden, "application/json"));
        }

        ep.PreProcessor<AuthenticationPreprocessor>(Order.Before);
    };
});

app.UseSerilogRequestLogging();

app.UseHangfireDashboard(appConfig.Hangfire.DashboardToken, dashboardPath: "/hangfire");
app.UseRecurringJobs();

app.UseSwaggerGen();
app.UseSwaggerUi();

app.MapGet("/api/health", () => Results.Ok(new { status = "healthy" }));
app.MapGet("/", () => Results.Ok(new { message = "SkillOS API is running!" }));

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    var logger = scope.ServiceProvider.GetService<ILogger<Program>>();
    await SkillOS.Persistance.Seeding.CatalogDatabaseSeeder.SeedCatalogDataAsync(db, logger);

    // Development only: sample university catalogue.
    if (app.Environment.IsDevelopment())
    {
        await SkillOS.Persistance.Seeding.UniversityCatalogueSeeder.SeedAsync(db, logger);
    }
}

app.Run();
