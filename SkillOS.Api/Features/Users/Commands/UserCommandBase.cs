using System;

namespace SkillOS.Api.Features.Users.Commands;

/// <summary>
/// Fields shared by the create and update user commands. Password is deliberately NOT here —
/// it is set only on create, and changed only via the dedicated ResetUserPassword command.
/// </summary>
public abstract class UserCommandBase
{
    public string UserName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? LanguageCode { get; set; }

    /// <summary>
    /// Roles to assign. Replaces the user's existing role set on update. A user with no roles has
    /// no access to any protected endpoint — there is no implicit admin bypass.
    /// </summary>
    public List<Guid> RoleIds { get; set; } = new();
}
