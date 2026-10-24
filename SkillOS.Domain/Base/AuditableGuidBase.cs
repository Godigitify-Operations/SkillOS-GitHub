using System;

namespace SkillOS.Domain.Base;

public abstract class AuditableGuidBase : BaseEntity
{
    public Guid Id { get; set; }

    protected override string GetEntityId() => Id.ToString();
}
