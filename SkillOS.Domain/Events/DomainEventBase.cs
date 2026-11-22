namespace SkillOS.Domain.Events;

/// <summary>Domain event base. Must stay JSON-serializable: it travels as a Hangfire payload.</summary>
public abstract record DomainEventBase : IDomainEvent
{
    public DateTime OccurredAt { get; } = DateTime.UtcNow;
}
