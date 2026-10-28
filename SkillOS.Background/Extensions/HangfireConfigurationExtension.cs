using SkillOS.Background.Interface;
using SkillOS.Background.Manager.Interface;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Hangfire;
using Hangfire.Dashboard;
using Hangfire.PostgreSql;
using SkillOS.Domain;
namespace SkillOS.Background.Extensions;

/// <summary>
/// Extension methods for configuring Hangfire and background job services
/// </summary>
public static class HangfireConfigurationExtension
{
    /// <summary>
    /// Adds Hangfire background job services and registers the background job interfaces
    /// </summary>
    /// <param name="services">The service collection</param>
    /// <returns>The service collection for chaining</returns>
    public static IServiceCollection AddHangfireBackgroundServices(this IServiceCollection services)
    {
        services.AddScoped<IManager, Manager.Manager>();
        services.AddScoped<ISchedular, Schedular>();

        return services;
    }

    /// <summary>
    /// Configures Hangfire with PostgreSQL storage.
    /// </summary>
    /// <param name="services">The service collection</param>
    /// <param name="connectionString">
    /// The Npgsql connection string — the same one the DbContext uses.
    ///
    /// A string rather than an <c>IConfiguration</c> to read it out of: this project sits below
    /// SkillOS.Services and cannot see <c>AppConfiguration</c>, and a second place that knows
    /// the key <c>ConnectionStrings:DefaultConnection</c> is a second place for it to be wrong.
    /// The caller has the bound value already.
    /// </param>
    /// <returns>The service collection for chaining</returns>
    /// <summary>
    /// Configures Hangfire client with PostgreSQL storage for scheduling/enqueueing jobs.
    /// Does NOT run background worker dispatchers in this process.
    /// </summary>
    public static IServiceCollection AddHangfireConfiguration(this IServiceCollection services, string? connectionString)
    {
        services.AddHangfire(config =>
        {
            config.UsePostgreSqlStorage(options =>
            {
                options.UseNpgsqlConnection(connectionString);
            },
            new PostgreSqlStorageOptions
            {
                SchemaName = "hangfire",
                QueuePollInterval = TimeSpan.FromSeconds(15),
                JobExpirationCheckInterval = TimeSpan.FromHours(1),
                CountersAggregateInterval = TimeSpan.FromMinutes(5),
                PrepareSchemaIfNecessary = true
            });
        });

        return services;
    }

    /// <summary>
    /// Starts the Hangfire background job execution server with worker threads.
    /// Call this ONLY from a dedicated worker process, NOT from the web API.
    /// </summary>
    public static IServiceCollection AddHangfireWorkerServer(this IServiceCollection services)
    {
        services.AddHangfireServer();
        return services;
    }

    /// <summary>
    /// Configures Hangfire dashboard with authentication token and custom prefix
    /// </summary>
    /// <param name="app">The web application</param>
    /// <param name="authToken">
    /// The dashboard token, bound by the caller — see the note on <see cref="AddHangfireConfiguration"/>
    /// for why this is a value rather than a configuration key read here.
    /// </param>
    /// <param name="dashboardPath">The path prefix for the dashboard (default: "/hangfire")</param>
    /// <returns>The web application for chaining</returns>
    public static IApplicationBuilder UseHangfireDashboard(
        this IApplicationBuilder app,
        string? authToken,
        string dashboardPath = "/hangfire")
    {
        var token = authToken ?? throw new InvalidOperationException(
            "Hangfire dashboard token must be provided. Set 'Hangfire:DashboardToken' in configuration.");

        app.UseHangfireDashboard(dashboardPath, new DashboardOptions
        {
            //TODO: Set Authorization for Hangfire Dashboard
            DashboardTitle = "Hangfire Dashboard",
            StatsPollingInterval = 2000,
            DisplayStorageConnectionString = false,
            IsReadOnlyFunc = (DashboardContext context) => false
        });

        return app;
    }

    /// <summary>
    /// Registers (or updates) every recurring job. AddOrUpdate is idempotent, so running this on each
    /// startup is how a schedule change in code reaches an existing Hangfire database.
    /// </summary>
    public static IApplicationBuilder UseRecurringJobs(this IApplicationBuilder app)
    {
        using var scope = app.ApplicationServices.CreateScope();
        var schedular = scope.ServiceProvider.GetRequiredService<ISchedular>();

        // No recurring jobs yet. Register each one here with schedular.RegisterRecurringJob(...)
        // alongside its JobConstants entry and keyed IExecutor.
        _ = schedular;

        return app;
    }

    /// <summary>
    /// Custom authorization filter for Hangfire dashboard using token authentication
    /// </summary>
    private class HangfireAuthorizationFilter : IDashboardAuthorizationFilter
    {
        private readonly string _token;

        public HangfireAuthorizationFilter(string token)
        {
            _token = token;
        }

        public bool Authorize(DashboardContext context)
        {
            // Get HttpContext from DashboardContext
            var httpContext = context.GetHttpContext();
            
            if (httpContext == null)
                return false;
            
            var path = httpContext.Request.Path.Value ?? string.Empty;
            
            // Allow static resources (CSS, JS, fonts, images) without authentication
            if (path.Contains("/css/", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/js/", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/fonts/", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/img/", StringComparison.OrdinalIgnoreCase) ||
                path.Contains("/assets/", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".css", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".js", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".woff", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".woff2", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".ttf", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".eot", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".svg", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".png", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".jpg", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".gif", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".ico", StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
            
            // Check if token is provided in query string, header, or cookie
            var queryToken = httpContext.Request.Query["token"].FirstOrDefault();
            var headerToken = httpContext.Request.Headers["X-Hangfire-Token"].FirstOrDefault();
            var cookieToken = httpContext.Request.Cookies["HangfireAuthToken"];
            var providedToken = queryToken ?? headerToken ?? cookieToken;

            var isAuthorized = !string.IsNullOrEmpty(providedToken) && providedToken == _token;
            
            // If authorized and token is in query string, set cookie for subsequent requests
            if (isAuthorized && !string.IsNullOrEmpty(queryToken))
            {
                httpContext.Response.Cookies.Append("HangfireAuthToken", _token, new CookieOptions
                {
                    HttpOnly = true,
                    Secure = false, // Set to true in production with HTTPS
                    SameSite = SameSiteMode.Lax,
                    Expires = DateTimeOffset.UtcNow.AddHours(24)
                });
            }

            return isAuthorized;
        }
    }   
}

