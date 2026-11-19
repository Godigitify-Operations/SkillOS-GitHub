using System;

namespace SkillOS.Domain.Base;

public abstract class DateTimeAuditableBase : DomainEntity
{
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; } = false;
}
