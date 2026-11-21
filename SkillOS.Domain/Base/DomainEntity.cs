using SkillOS.Domain.Events;

namespace SkillOS.Domain.Base;

/// <summary>Base for entities that raise domain events; the events are dispatched after save.</summary>
public abstract class DomainEntity
{
    private readonly List<IDomainEvent> _domainEvents = [];

    public void AddDomainEvent(IDomainEvent domainEvent)
    {
        _domainEvents.Add(domainEvent);
    }

    public IReadOnlyList<IDomainEvent> GetDomainEvents() => new List<IDomainEvent>(_domainEvents);

    public void ClearDomainEvents() => _domainEvents.Clear();

    /// <summary>Display name for the activity log; override in concrete entities.</summary>
    public virtual string? GetEntityName() => null;
}
