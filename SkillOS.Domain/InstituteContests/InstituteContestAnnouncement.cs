using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.InstituteContests;

[Table("tbl_institute_contest_announcements")]
public class InstituteContestAnnouncement : AuditableGuidBase
{
    public Guid ContestId { get; set; }
    public InstituteContest? Contest { get; set; }

    public string Message { get; set; } = string.Empty;
    public Guid SentByUserId { get; set; }
    public DateTime SentAtUtc { get; set; }

    public override string? GetEntityName() => Message;
}
