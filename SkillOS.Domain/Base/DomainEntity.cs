using SkillOS.Domain.Events;

namespace SkillOS.Domain.Base;

/// <summary>
/// Base for entities that raise domain events. Holds a collection of events
/// that are collected and dispatched after save (e.g. via Hangfire).
/// </summary>
public abstract class DomainEntity
{
    private readonly List<IDomainEvent> _domainEvents = [];

    public void AddDomainEvent(IDomainEvent domainEvent)
    {
        _domainEvents.Add(domainEvent);
    }

    /// <summary>
    /// Returns a snapshot of domain events for dispatch; caller should then call ClearDomainEvents.
    /// </summary>
    public IReadOnlyList<IDomainEvent> GetDomainEvents() => new List<IDomainEvent>(_domainEvents);

    public void ClearDomainEvents() => _domainEvents.Clear();

    /// <summary>
    /// Returns a human-readable display name for activity log purposes.
    /// Override in concrete entities (e.g. return Title, Name, AdmissionNumber).
    /// </summary>
    public virtual string? GetEntityName() => null;
}
