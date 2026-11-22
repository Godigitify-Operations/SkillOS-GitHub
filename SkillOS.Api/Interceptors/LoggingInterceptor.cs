using Castle.DynamicProxy;
using System.Diagnostics;

namespace SkillOS.Api.Interceptors;

public class LoggingInterceptor : IInterceptor
{
    private readonly ILogger _logger;

    public LoggingInterceptor(ILogger<LoggingInterceptor> logger)
    {
        _logger = logger;
    }

    public void Intercept(IInvocation invocation)
    {
        var className = invocation.TargetType.Name;
        var methodName = invocation.Method.Name;
        var fullMethodName = $"{className}:{methodName}";

        _logger.LogInformation("{FullMethodName}:Started", fullMethodName);

        var stopwatch = Stopwatch.StartNew();
        
        try
        {
            invocation.Proceed();
            
            if (invocation.ReturnValue is Task task)
            {
                task.ContinueWith(t =>
                {
                    stopwatch.Stop();
                    
                    if (t.IsFaulted)
                    {
                        _logger.LogError(t.Exception?.GetBaseException(), 
                            " {FullMethodName}:Ended with Exception - ExecutionTime: {ExecutionTime}ms", 
                            fullMethodName, stopwatch.ElapsedMilliseconds);
                    }
                    else
                    {
                        _logger.LogInformation("{FullMethodName}:Ended - ExecutionTime: {ExecutionTime}ms", 
                            fullMethodName, stopwatch.ElapsedMilliseconds);
                    }
                }, TaskContinuationOptions.ExecuteSynchronously);
            }
            else
            {
                stopwatch.Stop();
                
                _logger.LogInformation("{FullMethodName}:Ended - ExecutionTime: {ExecutionTime}ms", 
                    fullMethodName, stopwatch.ElapsedMilliseconds);
            }
        }
        catch (Exception ex)
        {
            stopwatch.Stop();
            
            _logger.LogError(ex, "{FullMethodName}:Ended with Exception - ExecutionTime: {ExecutionTime}ms", 
                fullMethodName, stopwatch.ElapsedMilliseconds);
            
            throw;
        }
    }
}
