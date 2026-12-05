using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Universities;

namespace SkillOS.Domain.InstituteContests;

[Table("tbl_institute_contest_cohorts")]
public class InstituteContestCohort : AuditableGuidBase
{
    public Guid ContestId { get; set; }
    public InstituteContest? Contest { get; set; }

    public Guid CohortId { get; set; }
    public Cohort? Cohort { get; set; }

    public string CohortNameSnapshot { get; set; } = string.Empty;

    public override string? GetEntityName() => CohortNameSnapshot;
}
