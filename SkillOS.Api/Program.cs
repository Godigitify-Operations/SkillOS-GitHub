using System.Reflection;
using FastEndpoints.Swagger;
using FluentValidation;
using Mapster;
using Serilog;
using SkillOS.Api.EventHandlers;
using SkillOS.Api.Extensions;
using SkillOS.Api.Middleware;
using SkillOS.Api.Services.JudgeBox;
using SkillOS.Api.Utilities;
using SkillOS.Background.Executor;
using SkillOS.Background.Extensions;
using SkillOS.Domain.Events;
using SkillOS.Services.Configuration;

var builder = WebApplication.CreateBuilder();

builder.Configuration.AddJsonFile("secrets.json", optional: true, reloadOnChange: false);

// Bind every setting once; nothing below reads builder.Configuration again. Validate() fails
// startup when a required value is missing.
var appConfig = AppConfiguration.Initialize(builder.Configuration);
appConfig.Validate();
builder.Services.AddSingleton(appConfig);

// One key for both signing (JwtTokenGenerator) and validation (AddJwtAuthentication).
JwtTokenGenerator.Initialize(appConfig);

builder.Host.ConfigureSerilog(appConfig);

TypeAdapterConfig.GlobalSettings.Scan(Assembly.GetExecutingAssembly());

builder.Services.AddMediatRWithBehaviors();
builder.Services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());
builder.Services.ConfigureLocalization();

builder.Services.AddScoped<IDomainEventEnqueuer, SchedularDomainEventEnqueuer>();
builder.Services.AddExecutorRegistrations();

builder.Services.AddApplicationDatabase(appConfig);
builder.Services.AddRepositoriesWithScrutorAndLoggingProxy();
builder.Services.AddUtilityServices();
builder.Services.AddGoogleTokenClient();
builder.Services.AddGitHubTokenClient();
builder.Services.Configure<JudgeBoxOptions>(builder.Configuration.GetSection(JudgeBoxOptions.SectionName));
builder.Services.AddHttpClient<IJudgeBoxClient, JudgeBoxClient>((sp, client) =>
{
    var options = sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<JudgeBoxOptions>>().Value;
    if (!string.IsNullOrWhiteSpace(options.BaseUrl))
    {
        client.BaseAddress = new Uri(options.BaseUrl.TrimEnd('/') + "/");
    }
    client.Timeout = TimeSpan.FromSeconds(Math.Clamp(options.TimeoutSeconds, 5, 180));
});
builder.Services.AddServicesWithScrutorAndLoggingProxy();

builder.Services.AddMemoryCache();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddJwtAuthentication(appConfig);
builder.Services.AddFrontendCors(appConfig);
builder.Services.AddAuthRateLimiting();
builder.Services.AddSkillOSFastEndpoints();

builder.Services.AddHangfireConfiguration(appConfig.ConnectionStrings.DefaultConnection);
builder.Services.AddHangfireWorkerServer();
builder.Services.AddHangfireBackgroundServices();

var app = builder.Build();

app.LogJwtConfiguration(appConfig);

app.UseMiddleware<GlobalExceptionHandlingMiddleware>();
app.UseRequestLocalization();

app.MigrateDatabase();

app.UseRouting();
// CORS after UseRouting, before authentication.
app.UseCors(HttpPolicyExtensions.FrontendCorsPolicy);
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.UseSkillOSFastEndpoints();

app.UseSerilogRequestLogging();

app.UseHangfireDashboard(appConfig.Hangfire.DashboardToken, dashboardPath: "/hangfire");
app.UseRecurringJobs();

app.UseSwaggerGen();
app.UseSwaggerUi();

app.MapGet("/api/health", () => Results.Ok(new { status = "healthy" }));
app.MapGet("/", () => Results.Ok(new { message = "SkillOS API is running!" }));

/*
 * Seed reference data using console command: dotnet run -- seed-reference-data not on app startup. This is to avoid seeding reference data in production environments.
 * Uncomment the line below to seed reference data.
 */
if (args.Contains("seed-reference-data"))
{
    await app.SeedReferenceDataAsync();
    return;   // exit instead of starting the web server
}

app.Run();
