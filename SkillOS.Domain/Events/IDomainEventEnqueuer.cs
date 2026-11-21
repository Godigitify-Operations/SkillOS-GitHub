namespace SkillOS.Domain.Events;

/// <summary>Queues domain events for background dispatch; Persistence calls it after commit.</summary>
public interface IDomainEventEnqueuer
{
    void Enqueue(IReadOnlyList<IDomainEvent> events);
}
