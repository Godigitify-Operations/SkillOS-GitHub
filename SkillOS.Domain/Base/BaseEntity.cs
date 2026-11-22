using SkillOS.Domain.Events;

namespace SkillOS.Domain.Base;

public abstract class BaseEntity : AuditableBase
{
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

    protected abstract string GetEntityId();
}
