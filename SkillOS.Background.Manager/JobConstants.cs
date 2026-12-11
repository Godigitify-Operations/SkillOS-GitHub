namespace SkillOS.Domain
{
    /// <summary>
    /// Job names understood by <see cref="SkillOS.Background.Manager.Manager"/>. Each constant must have a
    /// matching keyed IExecutor registration in ExecutorConfigurationExtension.AddExecutorRegistrations.
    /// </summary>
    public static class JobConstants
    {
        public const string DomainEventDispatcherJob = "DomainEventDispatcher";
        public const string JudgeContestSubmissionJob = "JudgeContestSubmission";
    }
}
