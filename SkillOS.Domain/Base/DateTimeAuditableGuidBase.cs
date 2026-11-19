using System;

namespace SkillOS.Domain.Base;

public abstract class DateTimeAuditableGuidBase: DateTimeAuditableBase
{
    public Guid Id { get; set; }
}
