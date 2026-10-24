using Hangfire.Logging;
using Microsoft.Extensions.Logging;
using LogLevel = Microsoft.Extensions.Logging.LogLevel;

namespace SkillOS.Background;
public class HangfireLoggerProvider : ILogProvider
{
    private readonly ILoggerFactory _loggerFactory;
    private readonly LogLevel _minimumLevel;

    public HangfireLoggerProvider(ILoggerFactory loggerFactory, LogLevel minimumLevel)
    {
        _loggerFactory = loggerFactory;
        _minimumLevel = minimumLevel;
    }

    public ILog GetLogger(string name)
    {
        return new HangfireLogger(_loggerFactory.CreateLogger(name), _minimumLevel);
    }

    private class HangfireLogger : ILog
    {
        private readonly ILogger _logger;
        private readonly LogLevel _minimumLevel;

        public HangfireLogger(ILogger logger, LogLevel minimumLevel)
        {
            _logger = logger;
            _minimumLevel = minimumLevel;
        }

        public bool Log(Hangfire.Logging.LogLevel logLevel, Func<string> messageFunc, Exception? exception = null)
        {
            if (messageFunc == null)
            {
                return true;
            }

            var msLogLevel = ConvertLogLevel(logLevel);

            // Skip if below minimum level
            if (msLogLevel < _minimumLevel)
            {
                return false;
            }

            var message = messageFunc();
            if (exception != null)
            {
                _logger.Log(msLogLevel, exception, message);
            }
            else
            {
                _logger.Log(msLogLevel, message);
            }

            return true;
        }

        private static LogLevel ConvertLogLevel(Hangfire.Logging.LogLevel logLevel)
        {
            switch (logLevel)
            {
                case Hangfire.Logging.LogLevel.Trace:
                    return LogLevel.Trace;
                case Hangfire.Logging.LogLevel.Debug:
                    return LogLevel.Debug;
                case Hangfire.Logging.LogLevel.Info:
                    return LogLevel.Information;
                case Hangfire.Logging.LogLevel.Warn:
                    return LogLevel.Warning;
                case Hangfire.Logging.LogLevel.Error:
                    return LogLevel.Error;
                case Hangfire.Logging.LogLevel.Fatal:
                    return LogLevel.Critical;
                default:
                    return LogLevel.Information;
            }
        }
    }
}