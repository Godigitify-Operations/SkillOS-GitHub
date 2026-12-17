using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Domain.Courses;

[Table("tbl_course_labs")]
public class CourseLab : AuditableGuidBase
{
    public Guid ModuleId { get; set; }
    public CourseCurriculumModule? Module { get; set; }

    public Guid? LectureId { get; set; }
    public CourseCurriculumLecture? Lecture { get; set; }

    public string LabCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public LabCategory Category { get; set; } = LabCategory.Guided;

    public string LabContent { get; set; } = string.Empty;

    public LabSubmissionType SubmissionType { get; set; } = LabSubmissionType.Code;
    public LabRuntimeLanguage? RuntimeLanguage { get; set; }
    public List<string> AllowedLanguages { get; set; } = new();
    public string? SetupSql { get; set; }
    /// <summary>Optional per-language custom source wrappers. Omitted languages use signature-generated runners.</summary>
    public Dictionary<string, string>? RunnerTemplateOverrides { get; set; }
    /// <summary>Optional function-based problem contract for LeetCode-style starter code and driver generation.</summary>
    public ProblemFunctionSignature? FunctionSignature { get; set; }
    public int TotalPoints { get; set; } = 100;
    public int PassPoints { get; set; } = 70;
    public int? MaxAttempts { get; set; }
    public int? TimeLimitMinutes { get; set; }

    public ContentVisibility Visibility { get; set; } = ContentVisibility.VisibleToStudents;

    [NotMapped]
    public bool IsScheduled => AvailableFrom.HasValue || AvailableUntil.HasValue;

    public DateTime? AvailableFrom { get; set; }
    public DateTime? AvailableUntil { get; set; }

    [NotMapped]
    public bool HasStarterCode => StarterFiles != null && StarterFiles.Count > 0;

    public int OrderIndex { get; set; }

    public ICollection<LabStarterFile> StarterFiles { get; set; } = new List<LabStarterFile>();
    public ICollection<LabAttachment> Attachments { get; set; } = new List<LabAttachment>();
    public ICollection<LabTestCase> TestCases { get; set; } = new List<LabTestCase>();

    public override string? GetEntityName() => $"{LabCode} - {Title}";
}
