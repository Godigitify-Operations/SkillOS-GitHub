using System;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.User;

namespace SkillOS.Domain.Base;

public abstract class AuditableBase : DomainEntity
{
    public Guid? CreatedBy { get; set; }
    public User.User? CreatedByUser { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Guid? UpdatedBy { get; set; }
    public User.User? UpdatedByUser { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; } = false;
}
