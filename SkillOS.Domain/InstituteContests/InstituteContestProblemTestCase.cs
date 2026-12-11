using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.InstituteContests;

[Table("tbl_institute_contest_problem_test_cases")]
public class InstituteContestProblemTestCase : AuditableGuidBase
{
    public Guid ProblemId { get; set; }
    public InstituteContestProblem? Problem { get; set; }

    public string Title { get; set; } = string.Empty;
    public string? Input { get; set; }
    public string ExpectedOutput { get; set; } = string.Empty;

    public bool IsHidden { get; set; } = false;
    public int PointsWeight { get; set; } = 10;
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => Title;
}
