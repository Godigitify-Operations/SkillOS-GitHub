namespace SkillOS.Background.Interface;

public interface ISchedular
{
    /// <summary>
    /// Runs a job immediately
    /// </summary>
    /// <param name="jobName">The name of the job to run</param>
    /// <param name="data">The data for the job</param>
    /// <returns>The ID of the scheduled job</returns>
    public Task<string> RunNow(string jobName, Dictionary<string, object> data);

    /// <summary>
    /// Schedules a job to run after a specified delay
    /// </summary>
    /// <param name="jobName">The name of the job to run</param>
    /// <param name="data">The data for the job</param>
    /// <param name="delay">The delay before running the job</param>
    /// <returns>The ID of the scheduled job</returns>
    public Task<string> ScheduleAfterDelay(string jobName, Dictionary<string, object> data, TimeSpan delay);

    /// <summary>
    /// Registers a recurring job based on a CRON expression
    /// </summary>
    /// <param name="recurringJobId">The unique identifier for the recurring job</param>
    /// <param name="jobName">The name of the job to run</param>
    /// <param name="data">The data for the job</param>
    /// <param name="cronExpression">The CRON expression defining the schedule</param>
    /// <param name="timeZone">Optional time zone for the CRON expression; defaults to UTC</param>
 
    public void RegisterRecurringJob(
        string recurringJobId,
        string jobName,
        Dictionary<string, object> data,
        string cronExpression,
        TimeZoneInfo? timeZone = null);

    /// <summary>
    /// Unregisters a recurring job
    /// </summary>
    /// <param name="recurringJobId">The unique identifier for the recurring job</param>
    public void UnregisterRecurringJob(string recurringJobId);
}
