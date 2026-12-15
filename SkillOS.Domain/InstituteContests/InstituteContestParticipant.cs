using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.InstituteContests;

public enum ContestParticipantState
{
    Active = 0,
    Cancelled = 1,
    Approved = 2,
}

[Table("tbl_institute_contest_participants")]
public class InstituteContestParticipant : AuditableGuidBase
{
    public Guid ContestId { get; set; }
    public InstituteContest? Contest { get; set; }

    public Guid UserId { get; set; }
    public string StudentNameSnapshot { get; set; } = string.Empty;
    public string InitialsSnapshot { get; set; } = string.Empty;
    public string RollNumberSnapshot { get; set; } = string.Empty;
    public string SectionSnapshot { get; set; } = string.Empty;

    public DateTime JoinedAtUtc { get; set; }
    public DateTime LastActiveAtUtc { get; set; }

    public int TotalScore { get; set; }
    public int PenaltySeconds { get; set; }
    public int TabSwitches { get; set; }
    public string IntegrityNote { get; set; } = "Clean";
    public ContestParticipantState State { get; set; } = ContestParticipantState.Active;
    public DateTime? CancelledAtUtc { get; set; }
    public string? CancellationReason { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    public string? DraftsJson { get; set; }

    public ICollection<InstituteContestSubmission> Submissions { get; set; } = new List<InstituteContestSubmission>();
    public ICollection<InstituteContestIntegrityAlert> IntegrityAlerts { get; set; } = new List<InstituteContestIntegrityAlert>();

    public override string? GetEntityName() => StudentNameSnapshot;
}
