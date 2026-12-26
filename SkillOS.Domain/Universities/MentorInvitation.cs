using System;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Universities;

[Table("tbl_mentor_invitations")]
public class MentorInvitation : AuditableGuidBase
{
    public Guid? UniversityId { get; set; }
    public University? University { get; set; }

    public Guid? CohortId { get; set; }
    public Cohort? Cohort { get; set; }
    public int? Semester { get; set; }

    public Guid? CourseId { get; set; }
    public Guid? InstructorId { get; set; }

    public string Email { get; set; } = string.Empty;
    public string? FullName { get; set; }

    public string InvitationTokenHash { get; set; } = string.Empty;
    public string InvitationTokenSalt { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }

    public InvitationStatus Status { get; set; } = InvitationStatus.Pending;
    public DateTime? AcceptedAt { get; set; }

    public Guid InvitedByUserId { get; set; }
    public Guid? UserId { get; set; }

    public override string? GetEntityName() => $"{Email} (Mentor - {CohortId})";
}
