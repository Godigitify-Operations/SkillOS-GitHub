using System;

namespace SkillOS.Domain.Base;

public abstract class AuditableIntBase : BaseEntity
{
    public int Id { get; set; }

    protected override string GetEntityId() => Id.ToString();
}
