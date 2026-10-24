namespace SkillOS.Domain.Events;

/// <summary>
/// Enqueues domain events for background processing (e.g. via Schedular/Executor).
/// Persistence calls this after commit; implementation in API (or host) uses ISchedular.RunNow.
/// </summary>
public interface IDomainEventEnqueuer
{
    void Enqueue(IReadOnlyList<IDomainEvent> events);
}
