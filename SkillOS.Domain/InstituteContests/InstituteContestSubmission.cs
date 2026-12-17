using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.InstituteContests;

[Table("tbl_institute_contest_submissions")]
public class InstituteContestSubmission : AuditableGuidBase
{
    public Guid ContestId { get; set; }
    public InstituteContest? Contest { get; set; }

    public Guid ProblemId { get; set; }
    public InstituteContestProblem? Problem { get; set; }

    public Guid ParticipantId { get; set; }
    public InstituteContestParticipant? Participant { get; set; }

    public Guid UserId { get; set; }
    public string ProblemCodeSnapshot { get; set; } = string.Empty;
    public string ProblemTitleSnapshot { get; set; } = string.Empty;

    public string Language { get; set; } = string.Empty;
    public string SourceCode { get; set; } = string.Empty;
    public string Verdict { get; set; } = "Wrong Answer";
    public int Score { get; set; }
    public int RuntimeMs { get; set; }
    public int MinutesElapsed { get; set; }
    public DateTime SubmittedAtUtc { get; set; }
    public string? TestResultsJson { get; set; }

    public override string? GetEntityName() => $"{ProblemCodeSnapshot}:{Verdict}";
}
