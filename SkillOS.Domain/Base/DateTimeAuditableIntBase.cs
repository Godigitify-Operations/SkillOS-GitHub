using System;

namespace SkillOS.Domain.Base;

public abstract class DateTimeAuditableIntBase: DateTimeAuditableBase
{
    public int Id { get; set; }
}
