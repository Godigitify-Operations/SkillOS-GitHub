using System;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;
using SkillOS.Domain.User;

namespace SkillOS.Domain.Universities;

[Table("tbl_cohort_members")]
public class CohortMember : AuditableGuidBase
{
    public Guid CohortId { get; set; }
    public Cohort? Cohort { get; set; }

    public Guid LearnerId { get; set; }
    public Learner? Learner { get; set; }

    public CohortMemberStatus Status { get; set; } = CohortMemberStatus.Active;
    public int? Semester { get; set; }
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LeftAt { get; set; }
    public string? LeftReason { get; set; }

    public Guid? TransferredToCohortId { get; set; }
    public Cohort? TransferredToCohort { get; set; }

    public Guid? PaymentId { get; set; }

    public override string? GetEntityName() => $"Member {LearnerId} in Cohort {CohortId}";
}
