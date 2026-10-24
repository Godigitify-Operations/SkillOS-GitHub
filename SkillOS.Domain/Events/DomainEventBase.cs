namespace SkillOS.Domain.Events;

/// <summary>
/// Base for domain events; captures UTC timestamp at creation.
/// Event types must be JSON-serializable for Hangfire payload.
/// </summary>
public abstract record DomainEventBase : IDomainEvent
{
    public DateTime OccurredAt { get; } = DateTime.UtcNow;
}
