using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.InstituteContests;

[Table("tbl_institute_contest_problems")]
public class InstituteContestProblem : AuditableGuidBase
{
    public Guid ContestId { get; set; }
    public InstituteContest? Contest { get; set; }

    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Difficulty { get; set; } = "Medium";
    public int Points { get; set; }
    public int TestCasesCount { get; set; }
    public int HiddenCasesCount { get; set; }
    public List<string> Tags { get; set; } = new();
    public int DisplayOrder { get; set; }
    public string? SetupSql { get; set; }
    /// <summary>Optional per-language custom source wrappers. Omitted languages use signature-generated runners.</summary>
    public Dictionary<string, string>? RunnerTemplateOverrides { get; set; }
    /// <summary>Optional function-based problem contract for LeetCode-style starter code and driver generation.</summary>
    public ProblemFunctionSignature? FunctionSignature { get; set; }

    public ICollection<InstituteContestProblemTestCase> TestCases { get; set; } = new List<InstituteContestProblemTestCase>();

    public override string? GetEntityName() => Title;
}
