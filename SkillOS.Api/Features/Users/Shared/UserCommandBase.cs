using System;

namespace SkillOS.Api.Features.Users.Shared;

/// <summary>Shared by create and update. No Password: it is set on create and changed via ResetUserPassword.</summary>
public abstract class UserCommandBase
{
    public string UserName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? LanguageCode { get; set; }

    /// <summary>Replaces the role set on update. No roles means no access to anything protected.</summary>
    public List<Guid> RoleIds { get; set; } = new();
}
