namespace SkillOS.Domain.Events;

/// <summary>Queues domain events for background dispatch; Persistence calls it after commit.</summary>
public interface IDomainEventEnqueuer
{
    Task EnqueueAsync(IReadOnlyList<IDomainEvent> events, CancellationToken cancellationToken = default);
}
