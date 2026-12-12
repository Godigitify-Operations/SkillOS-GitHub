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
    public string? ProfileImageBlobKey { get; set; }
    public string? SignUpProvider { get; set; }
    public string? GitHubUrl { get; set; }
    public string? LinkedInUrl { get; set; }
    public string? PortfolioUrl { get; set; }

    /// <summary>University association for institute staff accounts; null for unaffiliated/platform accounts.</summary>
    public Guid? UniversityId { get; set; }
    public virtual Universities.University? University { get; set; }

    public virtual ICollection<UserPermission> UserPermissions { get; set; } = new List<UserPermission>();
    public virtual ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();

    /// <summary>Null for non-learner accounts. A navigation so registration saves user, role and profile in one SaveChanges.</summary>
    public virtual Learner? Learner { get; set; }

    public override string? GetEntityName() => UserName;
}
