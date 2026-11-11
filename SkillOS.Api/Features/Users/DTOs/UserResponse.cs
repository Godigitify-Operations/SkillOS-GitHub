using System;

namespace SkillOS.Api.Features.Users.DTOs;

public class UserResponse
{
    public Guid Id { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string? FullName { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public bool IsActive { get; set; }
    public string? LanguageCode { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public List<UserRoleResponse> Roles { get; set; } = new();
}

public class UserRoleResponse
{
    public Guid RoleId { get; set; }
    public string Name { get; set; } = string.Empty;
}
