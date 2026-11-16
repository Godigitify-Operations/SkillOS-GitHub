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

// Optional secrets (connection string, Application Insights, JwtSettings, Hangfire). Overrides appsettings when present.
builder.Configuration.AddJsonFile("secrets.json", optional: true, reloadOnChange: false);

// ── CONFIGURATION ─────────────────────────────────────────────────────────────
// Every setting this system reads is bound HERE, once, from the fully-merged IConfiguration, and
// nothing below this line touches builder.Configuration again. Validate() refuses to start when a
// value the process genuinely cannot run without is absent, and reports all of them together.
//
// It happens first because Serilog, the DbContext and the JWT middleware all need values from it,
// and because the alternative — each of them reading configuration for itself — is how the signing
// key and the validating key drift apart.
var appConfig = AppConfiguration.Initialize(builder.Configuration);
appConfig.Validate();

// Injected everywhere it is needed. AppConfiguration.Current exists for the few callers with no
// constructor to put it in — the Serilog bootstrap below, JwtTokenGenerator, GoogleOAuthState.
builder.Services.AddSingleton(appConfig);
// ─────────────────────────────────────────────────────────────────────────────

// One key, resolved once, used by BOTH the generator that signs tokens and the bearer middleware
// that validates them. Divergence here presents as every request returning 401.
JwtTokenGenerator.Initialize(appConfig);

// Configure Serilog using extension method
builder.Host.ConfigureSerilog(appConfig);

// Configure Mapster — scan all IRegister implementations in this assembly
TypeAdapterConfig.GlobalSettings.Scan(Assembly.GetExecutingAssembly());

// Add MediatR with pipeline behaviors using extension method
builder.Services.AddMediatRWithBehaviors();

// Add FluentValidation
builder.Services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());

// Configure localization using extension method
builder.Services.ConfigureLocalization();

// ApplicationDbContext calls IDomainEventEnqueuer after save; this enqueues via Schedular so Executor runs.
builder.Services.AddScoped<IDomainEventEnqueuer, SchedularDomainEventEnqueuer>();

// Register background job executors (Manager resolves IExecutor by job name)
builder.Services.AddExecutorRegistrations();

// Add PostgreSQL DbContext with snake_case naming convention. Non-null: Validate() above refuses to
// start without it, so by this line it cannot be missing.
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(appConfig.ConnectionStrings.DefaultConnection, npgsql =>
        npgsql.ConfigureDataSource(dataSource => dataSource.EnableDynamicJson())));

// Add repositories with Scrutor and logging proxy
builder.Services.AddRepositoriesWithScrutorAndLoggingProxy();

// Register utility services (needed by AuthenticationPreprocessor)
builder.Services.AddUtilityServices();

// The one outbound HTTP API this system calls: Google's token endpoint, declared as
// IGoogleTokenApi and implemented by Refit. It goes through IHttpClientFactory, which matters
// because Scrutor registers every service per-scope — a `new HttpClient()` inside one would be a
// fresh socket pool per request, while the factory pools and recycles handlers.
//
// AddRefitGENERATEDClient, not AddRefitClient: Refit 14 generates the implementation at compile
// time from the interface, and the plain AddRefitClient asks for the REFLECTION request builder,
// which ships in a separate package this solution does not reference. That combination builds
// cleanly and then throws NotSupportedException the first time somebody presses Continue with
// Google — a DI-time failure, not a compile-time one, so nothing catches it earlier.
builder.Services
    .AddRefitGeneratedClient<IGoogleTokenApi>()
    .ConfigureHttpClient(client => client.BaseAddress = new Uri(IGoogleTokenApi.BaseAddress));

// Register services with Scrutor (automatic service registration)
builder.Services.AddServicesWithScrutorAndLoggingProxy();

// Add API Explorer services required by FastEndpoints.Swagger
builder.Services.AddEndpointsApiExplorer();

// Add authentication services
// NOTE: appConfig.Jwt is the same object JwtTokenGenerator.Initialize() was given above. One source
// for both halves guarantees ZERO divergence between the signing key and the validation key.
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
            // Fires when Microsoft.IdentityModel rejects the token (wrong key, expired, bad issuer/audience).
            // The exception message tells you EXACTLY which validation rule failed.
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

            // Fires after a successful token validation — confirms the principal and key claims.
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

            // Fires when the middleware returns a 401 challenge response to the client.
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

// Add authorization services
builder.Services.AddAuthorization();

// Configure CORS — origins are environment-specific via appsettings.
//
// This is load-bearing now rather than defensive: skillos-web's browser code calls this API
// DIRECTLY, so every one of those requests is cross-origin (the site and the API are two App
// Services on two hostnames). An origin missing from Cors:AllowedOrigins does not degrade anything —
// it fails those calls in the browser, and does so with a console message rather than a response the
// client can show.
//
// Note the blast radius includes the ANONYMOUS endpoints, which is newer than the rest of this:
// /api/auth/verification/send and /verify are called by the browser too. So a wrong origin no longer
// merely locks out people who are already signed in — nobody can register either, and the site looks
// entirely healthy while it happens.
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
        // Partition by connection peer IP. Do not read caller-supplied X-Forwarded-For headers
        // directly, as an untrusted client can rotate them per attempt to evade rate limits.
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

// Add FastEndpoints with global preprocessor
builder.Services.AddFastEndpoints(o =>
{
    o.IncludeAbstractValidators = true;
    // Ensure scanning includes the current assembly for global preprocessors
    o.Assemblies = new[] { Assembly.GetExecutingAssembly() };
});

builder.Services.SwaggerDocument(o => o.AutoTagPathSegmentIndex = 0); // Define Swagger document

// Add Hangfire Configuration
builder.Services.AddHangfireConfiguration(appConfig.ConnectionStrings.DefaultConnection);
builder.Services.AddHangfireWorkerServer();
builder.Services.AddHangfireBackgroundServices();

var app = builder.Build();

// ── JWT STARTUP DIAGNOSTIC ────────────────────────────────────────────────────
// Cross-checks the key used by JwtTokenGenerator (signs tokens) against the key
// loaded into AddJwtBearer (validates tokens). If these two previews ever differ,
// every request will return 401 "The signature key was not found".
// ─────────────────────────────────────────────────────────────────────────────
{
    var startupLog = app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Startup");

    // JwtTokenGenerator.KeyPreview reflects what was stored at Initialize() time.
    var generatorKeyPreview = JwtTokenGenerator.KeyPreview;

    // Bearer middleware preview: the same appConfig.Jwt.SecretKey passed to AddJwtBearer above.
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

// Add global exception handling middleware
app.UseMiddleware<GlobalExceptionHandlingMiddleware>();

// Use localization middleware
app.UseRequestLocalization();

// Apply pending migrations at startup.
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    context.Database.Migrate();
}

// Enable routing (required for endpoint metadata in preprocessors)
app.UseRouting();

// CORS must be after UseRouting and before UseAuthentication/UseAuthorization
app.UseCors("AllowFrontend");

// Enforce rate limits on sensitive endpoints (e.g. login)
app.UseRateLimiter();

// Add authentication and authorization middleware (must be after UseRouting and before UseFastEndpoints)
app.UseAuthentication();
app.UseAuthorization();

// Add FastEndpoints middleware
app.UseFastEndpoints(c =>
{
    // Normalize every DateTime crossing the API boundary to UTC (in) / 'Z'-suffixed (out),
    // so clients can send/receive in their own format but storage stays strictly UTC.
    c.Serializer.Options.Converters.Add(new UtcDateTimeJsonConverter());
    c.Serializer.Options.Converters.Add(new UtcNullableDateTimeJsonConverter());

    // Request validation short-circuits before the handler, so it never reaches ResponseHandler and
    // would otherwise answer with the FastEndpoints built-in ErrorResponse — an object KEYED BY
    // FIELD (`errors: { userName: [...] }`) rather than the `errors: [...]` array every other
    // failure uses. This normalizes it, so the API has exactly ONE error envelope.
    c.Errors.ResponseBuilder = (failures, _, statusCode) =>
        ValidationErrorResponseBuilder.Build(failures, statusCode);

    c.Versioning.Prefix = "v";
    c.Versioning.DefaultVersion = 0;
    c.Versioning.PrependToRoute = false;
    c.Endpoints.ShortNames = true;
    c.Endpoints.Configurator = ep =>
    {
        var hasSkillOSAccess = ep.EndpointAttributes?.Any(a => a is SkillOSAccessAttribute) == true;
        // Allow anonymous only when SkillOSAccessAttribute is NOT present
        if (!hasSkillOSAccess)
        {
            ep.AllowAnonymous();
        }

        // AuthenticationPreprocessor answers 401/403 by short-circuiting, so those statuses never
        // appear in an endpoint's Results<...> union and Swagger couldn't know about them — a
        // generated client would be typed as though authentication can't fail. Declared here rather
        // than on each endpoint so it stays true for every endpoint added later.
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

// Add Hangfire Dashboard with authentication token and custom path
app.UseHangfireDashboard(appConfig.Hangfire.DashboardToken, dashboardPath: "/hangfire");
app.UseRecurringJobs();

app.UseSwaggerGen();
app.UseSwaggerUi();

app.MapGet("/api/health", () => Results.Ok(new { status = "healthy" }));
app.MapGet("/", () => Results.Ok(new { message = "SkillOS API is running!" }));

// Seed onboarding catalog data (courses, tech roles, institutions) if empty
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    var logger = scope.ServiceProvider.GetService<ILogger<Program>>();
    await SkillOS.Persistance.Seeding.CatalogDatabaseSeeder.SeedCatalogDataAsync(db, logger);

    // Development only: Seed sample university catalogue data (IKGPTU B.Tech CSE) for local testing.
    // Never runs in Production/Staging.
    if (app.Environment.IsDevelopment())
    {
        await SkillOS.Persistance.Seeding.UniversityCatalogueSeeder.SeedAsync(db, logger);
    }
}

app.Run();
