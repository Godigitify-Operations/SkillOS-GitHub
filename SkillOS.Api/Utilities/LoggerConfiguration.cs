using Serilog;
using Serilog.Events;
using Serilog.Core;
using Microsoft.Extensions.Hosting;
using SkillOS.Services.Configuration;
using Serilog.Enrichers.WithCaller;

namespace SkillOS.Api.Utilities;

public static class LoggerUtility
{
    public static LogEventLevel GetMinimumLogLevel(string? logLevel)
    {
        return logLevel switch
        {
            "Verbose" => LogEventLevel.Verbose,
            "Debug" => LogEventLevel.Debug,
            "Information" => LogEventLevel.Information,
            "Warning" => LogEventLevel.Warning,
            "Error" => LogEventLevel.Error,
            "Critical" => LogEventLevel.Fatal,
            _ => LogEventLevel.Debug
        };
    }

    public static IHostBuilder ConfigureSerilog(this IHostBuilder hostBuilder, AppConfiguration configuration)
    {
        return hostBuilder.UseSerilog((context, services, loggerConfiguration) =>
        {
            // "Local", not "Development": file logging to ./Logs is opt-in.
            var isLocal = configuration.Observability.Environment.Equals("Local", StringComparison.OrdinalIgnoreCase);

            loggerConfiguration
                .Enrich.FromLogContext()
                .Enrich.WithMachineName()
                .Enrich.WithProcessId()
                .Enrich.WithThreadId()
                .Enrich.WithCaller()
                .MinimumLevel.ControlledBy(new LoggingLevelSwitch(GetMinimumLogLevel(configuration.Observability.MinimumLevel)))
                .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
                .MinimumLevel.Override("System", LogEventLevel.Warning)
                .MinimumLevel.Override("Microsoft.Hosting.Lifetime", LogEventLevel.Information);

            if (isLocal)
            {
                loggerConfiguration
                    .WriteTo.Console(outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {Caller} {Message:lj}{NewLine}{Exception}")
                    .WriteTo.File(
                        path: "./Logs/log-.txt",
                        outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {Caller} {Message:lj}{NewLine}{Exception}",
                        rollingInterval: RollingInterval.Day);
            }
            else
            {
                var connectionString = configuration.Observability.ApplicationInsightsConnectionString;
                if (!string.IsNullOrEmpty(connectionString))
                {
                    loggerConfiguration.WriteTo.ApplicationInsights(connectionString, TelemetryConverter.Traces);
                }
                else
                {
                    loggerConfiguration.WriteTo.Console(outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] {Caller} {Message:lj}{NewLine}{Exception}");
                }
            }
        });
    }
}