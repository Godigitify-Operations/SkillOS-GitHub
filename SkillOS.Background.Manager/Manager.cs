using Microsoft.Extensions.DependencyInjection;
using System.ComponentModel;
using Microsoft.Extensions.Logging;
using SkillOS.Background.Manager.Interface;
using SkillOS.Background.Executor.Interface;

namespace SkillOS.Background.Manager;

/// <summary>
/// Implementation of IManager for managing background jobs by name using Hangfire
/// </summary>
public class Manager(ILogger<Manager> logger, IServiceScopeFactory scopeFactory) : IManager
{
    [DisplayName("Job: {0}")]
    public async Task RunJob(string jobName, Dictionary<string, object> data)
    {
        try
        {
            logger.LogDebug("Manager:RunJob: {JobName}:Started", jobName);

            // 🔑 Create a scope for this job execution - ensures DbContext is properly disposed
            using var scope = scopeFactory.CreateScope();
            var executor = scope.ServiceProvider.GetKeyedService<IExecutor>(jobName);

            if (executor == null)
            {
                logger.LogWarning("Manager:RunJob: {JobName} Executor not found", jobName);
                return;
            }

            await executor.Execute(data);

            logger.LogDebug("Manager:RunJob: {JobName}:Ended", jobName);

        } // ✅ Scope disposed here = DbContext disposed = Database connection closed
        catch (Exception ex)
        {
            logger.LogError(ex, "Manager:RunJob: {JobName}:Error", jobName);
            throw;
        }
    }
}