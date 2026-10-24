using Hangfire;
using Microsoft.Extensions.Logging;
using SkillOS.Background.Interface;
using SkillOS.Background.Manager.Interface;

namespace SkillOS.Background;

/// <summary>
/// Implementation of ISchedular for managing recurring jobs using Hangfire
/// </summary>
public class Schedular(
    ILogger<Schedular> logger,
    IManager manager,
    IBackgroundJobClient backgroundJobClient,
    IRecurringJobManager recurringJobManager) : ISchedular
{
    public Task<string> RunNow(string jobName, Dictionary<string, object> data)
    {
        try
        {
            logger.LogDebug("Schedular:RunNow:Started");
            var jobId = backgroundJobClient.Enqueue(() => manager.RunJob(jobName, data));
            return Task.FromResult(jobId);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Schedular:RunNow:Error");
            throw;
        }
    }

    public Task<string> ScheduleAfterDelay(string jobName, Dictionary<string, object> data, TimeSpan delay)
    {
        try
        {
            logger.LogDebug("Schedular:ScheduleAfterDelay:Started");
            var jobId = backgroundJobClient.Schedule(() => manager.RunJob(jobName, data), delay);
            return Task.FromResult(jobId);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Schedular:ScheduleAfterDelay:Error");
            throw;
        }
    }

    public void RegisterRecurringJob(string recurringJobId, string jobName, Dictionary<string, object> data, string cronExpression, TimeZoneInfo? timeZone = null)
    {
        try
        {
            logger.LogDebug("Schedular:RegisterRecurringJob:Started");
            recurringJobManager.AddOrUpdate(recurringJobId, () => manager.RunJob(jobName, data), cronExpression, new RecurringJobOptions { TimeZone = timeZone ?? TimeZoneInfo.Utc });
            logger.LogDebug("Schedular:RegisterRecurringJob:Ended");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Schedular:RegisterRecurringJob:Error");
            throw;
        }
    }

    public void UnregisterRecurringJob(string recurringJobId)
    {
        try
        {
            logger.LogDebug("Schedular:UnregisterRecurringJob:Started");
            recurringJobManager.RemoveIfExists(recurringJobId);
            logger.LogDebug("Schedular:UnregisterRecurringJob:Ended");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Schedular:UnregisterRecurringJob:Error");
            throw;
        }
    }
}