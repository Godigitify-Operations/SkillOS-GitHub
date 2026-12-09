using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Universities;

namespace SkillOS.Domain.InstituteContests;

[Table("tbl_institute_contests")]
public class InstituteContest : AuditableGuidBase
{
    public Guid? UniversityId { get; set; }
    public University? University { get; set; }

    public string Slug { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
    public string? SeriesName { get; set; }
    public string? Guidelines { get; set; }

    public string Category { get; set; } = "sprint";
    public string CompetencyTier { get; set; } = "Intermediate";
    public string Scope { get; set; } = "private";
    public List<string> Domains { get; set; } = new();
    public List<string> Environments { get; set; } = new();

    public Guid? ProgrammeCourseId { get; set; }
    public ProgrammeCourse? ProgrammeCourse { get; set; }
    public string? LinkedCourseLabel { get; set; }

    public string Status { get; set; } = "draft";
    public DateTime StartAtUtc { get; set; }
    public DateTime? EndAtUtc { get; set; }
    public bool FlexibleStartWindow { get; set; }
    public int DurationMinutes { get; set; }
    public string SessionType { get; set; } = "timed";
    public bool GracePeriodEnabled { get; set; }

    public List<string> Languages { get; set; } = new();
    public bool FullScreenEnforcement { get; set; }
    public bool TabSwitchMonitor { get; set; }
    public int TabSwitchLimit { get; set; }
    public bool AiPlagiarismScan { get; set; }
    public bool ClipboardLock { get; set; }
    public bool PartialCreditEvaluation { get; set; }

    public string ScoringStyle { get; set; } = "icpc";
    public string ScoringModel { get; set; } = "ioi";
    public bool RealTimeLeaderboard { get; set; } = true;
    public int FreezeLeaderboardMinutes { get; set; }
    public bool AnonymousHandles { get; set; }
    public bool AutoIssueCertificate { get; set; }
    public int CompletionBenchmark { get; set; } = 60;
    public bool VirtualReplay { get; set; } = true;

    public ICollection<InstituteContestProblem> Problems { get; set; } = new List<InstituteContestProblem>();
    public ICollection<InstituteContestCohort> Cohorts { get; set; } = new List<InstituteContestCohort>();
    public ICollection<InstituteContestParticipant> Participants { get; set; } = new List<InstituteContestParticipant>();
    public ICollection<InstituteContestSubmission> Submissions { get; set; } = new List<InstituteContestSubmission>();
    public ICollection<InstituteContestIntegrityAlert> IntegrityAlerts { get; set; } = new List<InstituteContestIntegrityAlert>();
    public ICollection<InstituteContestAnnouncement> Announcements { get; set; } = new List<InstituteContestAnnouncement>();

    public override string? GetEntityName() => Title;
}
