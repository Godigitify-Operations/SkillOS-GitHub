using SkillOS.Domain.Base;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.User;

[Table("tbl_Users")]
public class User : AuditableGuidBase
{
    public string? Email { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string PasswordSalt { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public override bool IsActive { get; set; } = true;
    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpiresAt { get; set; }
    public DateTime? TokensRevokedBefore { get; set; }
    public string? LanguageCode { get; set; } = Common.LanguageCodes.English;

    public virtual ICollection<UserPermission> UserPermissions { get; set; } = new List<UserPermission>();
    public virtual ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();

    /// <summary>
    /// The learner profile, for accounts created through self-service registration. Null for every
    /// other kind of account, including the seeded administrator — which is why the profile fields
    /// are a separate row rather than more columns here.
    ///
    /// A navigation rather than a lookup by id so registration can attach it to a new user and let
    /// one SaveChanges insert the account, its role assignment and its profile together. Three
    /// separate saves is three ways to end up with an account that half exists.
    /// </summary>
    public virtual Learner? Learner { get; set; }

    public override string? GetEntityName() => UserName;
}
