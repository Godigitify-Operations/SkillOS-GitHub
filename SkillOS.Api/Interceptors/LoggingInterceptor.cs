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

        // Log method entry
        _logger.LogInformation("{FullMethodName}:Started", fullMethodName);

        var stopwatch = Stopwatch.StartNew();
        
        try
        {
            // Execute the actual method
            invocation.Proceed();
            
            // Handle async methods
            if (invocation.ReturnValue is Task task)
            {
                task.ContinueWith(t =>
                {
                    stopwatch.Stop();
                    
                    if (t.IsFaulted)
                    {
                        // Log method exit with exception
                        _logger.LogError(t.Exception?.GetBaseException(), 
                            " {FullMethodName}:Ended with Exception - ExecutionTime: {ExecutionTime}ms", 
                            fullMethodName, stopwatch.ElapsedMilliseconds);
                    }
                    else
                    {
                        // Log method exit with execution time
                        _logger.LogInformation("{FullMethodName}:Ended - ExecutionTime: {ExecutionTime}ms", 
                            fullMethodName, stopwatch.ElapsedMilliseconds);
                    }
                }, TaskContinuationOptions.ExecuteSynchronously);
            }
            else
            {
                stopwatch.Stop();
                
                // Log method exit with execution time
                _logger.LogInformation("{FullMethodName}:Ended - ExecutionTime: {ExecutionTime}ms", 
                    fullMethodName, stopwatch.ElapsedMilliseconds);
            }
        }
        catch (Exception ex)
        {
            stopwatch.Stop();
            
            // Log method exit with exception
            _logger.LogError(ex, "{FullMethodName}:Ended with Exception - ExecutionTime: {ExecutionTime}ms", 
                fullMethodName, stopwatch.ElapsedMilliseconds);
            
            throw; // Re-throw the exception
        }
    }
}
