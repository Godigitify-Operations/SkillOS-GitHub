using System;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Universities;

/// <summary>
/// A super admin's invitation for someone to administer one institute. Accepting it gives the account
/// the <c>InstituteAdmin</c> role and ties it to <see cref="UniversityId"/> — the campus login on the
/// shared account system, not a separate one.
/// </summary>
[Table("tbl_institute_admin_invitations")]
public class InstituteAdminInvitation : AuditableGuidBase
{
    public Guid UniversityId { get; set; }
    public University? University { get; set; }

    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }

    /// <summary>Optional words from the inviter, rendered into the invitation email.</summary>
    public string? PersonalNote { get; set; }

    /// <summary>SHA-256 of the raw token; the raw token only ever exists in the email link.</summary>
    public string InvitationTokenHash { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }

    public InvitationStatus Status { get; set; } = InvitationStatus.Pending;
    public DateTime? AcceptedAt { get; set; }

    public Guid InvitedByUserId { get; set; }
    public Guid? UserId { get; set; }

    public override string? GetEntityName() => $"{Email} (Institute admin - {UniversityId})";
}
