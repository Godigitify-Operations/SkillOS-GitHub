using System;

namespace SkillOS.Domain.Common;

public class UserContext
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string? UserRole { get; set; }
    public Guid? UniversityId { get; set; }
    public string? IpAddress { get; set; }
}
