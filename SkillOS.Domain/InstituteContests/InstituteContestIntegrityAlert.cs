using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.InstituteContests;

[Table("tbl_institute_contest_integrity_alerts")]
public class InstituteContestIntegrityAlert : AuditableGuidBase
{
    public Guid ContestId { get; set; }
    public InstituteContest? Contest { get; set; }

    public Guid ParticipantId { get; set; }
    public InstituteContestParticipant? Participant { get; set; }

    public Guid UserId { get; set; }
    public string StudentNameSnapshot { get; set; } = string.Empty;
    public string RollNumberSnapshot { get; set; } = string.Empty;

    public string Severity { get; set; } = "warning";
    public string Signal { get; set; } = string.Empty;
    public string Detail { get; set; } = string.Empty;

    public DateTime DetectedAtUtc { get; set; }
    public bool IsResolved { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
    public Guid? ResolvedByUserId { get; set; }

    public override string? GetEntityName() => Signal;
}
