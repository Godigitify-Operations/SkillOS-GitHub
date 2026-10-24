using MediatR;
using Microsoft.Extensions.Logging;
using System.Diagnostics;

namespace SkillOS.Api.Behaviors;

public class LoggingBehavior<TRequest, TResponse> : IPipelineBehavior<TRequest, TResponse>
    where TRequest : IRequest<TResponse>
{
    private readonly ILogger<LoggingBehavior<TRequest, TResponse>> _logger;

    public LoggingBehavior(ILogger<LoggingBehavior<TRequest, TResponse>> logger)
    {
        _logger = logger;
    }

    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next, CancellationToken cancellationToken)
    {
        var requestName = typeof(TRequest).Name;
        var requestType = GetRequestType(requestName);
        
        _logger.LogInformation("{RequestName}: Started", requestName);

        var stopwatch = Stopwatch.StartNew();
        
        try
        {
            var response = await next();
            
            stopwatch.Stop();
            _logger.LogInformation("{RequestName}: Completed - ExecutionTime: {ExecutionTime} ms", 
                requestName, stopwatch.ElapsedMilliseconds);
            
            return response;
        }
        catch (Exception ex)
        {
            stopwatch.Stop();
            _logger.LogError(ex, "{RequestName}: Failed - ExecutionTime: {ExecutionTime} ms", 
                requestName, stopwatch.ElapsedMilliseconds);
            
            throw;
        }
    }

    private static string GetRequestType(string requestName)
    {
        if (requestName.EndsWith("Command"))
            return "COMMAND";
        if (requestName.EndsWith("Query"))
            return "QUERY";
        return "REQUEST";
    }
}
