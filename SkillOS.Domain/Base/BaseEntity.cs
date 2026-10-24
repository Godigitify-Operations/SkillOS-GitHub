using SkillOS.Domain.Events;

namespace SkillOS.Domain.Base;

/// <summary>
/// Adds status change methods that raise EntityStatusChangedEvent.
/// Subclasses should override or set IsActive/IsDeleted as appropriate.
/// </summary>
public abstract class BaseEntity : AuditableBase
{
    /// <summary>
    /// Override in entities that support enable/disable. Default true.
    /// </summary>
    public virtual bool IsActive { get; set; } = true;

    public virtual void Enable()
    {
        if (IsActive) return;
        IsActive = true;
        AddDomainEvent(new EntityStatusChangedEvent(GetType().Name, GetEntityId(), EntityStatusAction.Enabled, GetEntityName()));
    }

    public virtual void Disable()
    {
        if (!IsActive) return;
        IsActive = false;
        AddDomainEvent(new EntityStatusChangedEvent(GetType().Name, GetEntityId(), EntityStatusAction.Disabled, GetEntityName()));
    }

    public virtual void Archive()
    {
        IsDeleted = true;
        AddDomainEvent(new EntityStatusChangedEvent(GetType().Name, GetEntityId(), EntityStatusAction.Archived, GetEntityName()));
    }

    public virtual void Delete()
    {
        IsDeleted = true;
        AddDomainEvent(new EntityStatusChangedEvent(GetType().Name, GetEntityId(), EntityStatusAction.Deleted, GetEntityName()));
    }

    public virtual void Restore()
    {
        IsDeleted = false;
        AddDomainEvent(new EntityStatusChangedEvent(GetType().Name, GetEntityId(), EntityStatusAction.Restored, GetEntityName()));
    }

    /// <summary>
    /// Override in subclasses to return the entity's primary key as string (Guid or int).
    /// </summary>
    protected abstract string GetEntityId();
}
