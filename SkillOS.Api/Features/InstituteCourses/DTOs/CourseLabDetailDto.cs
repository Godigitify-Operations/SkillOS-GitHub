using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class CourseLabDetailDto
{
    public Guid LabId { get; set; }
    public Guid ModuleId { get; set; }
    public Guid? LectureId { get; set; }
    public string LabCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public LabCategory Category { get; set; }
    public string LabContent { get; set; } = string.Empty;
    public LabSubmissionType SubmissionType { get; set; }
    public LabRuntimeLanguage? RuntimeLanguage { get; set; }
    public List<string> AllowedLanguages { get; set; } = [];
    public string? SetupSql { get; set; }
    public Dictionary<string, string>? RunnerTemplateOverrides { get; set; }
    public ProblemFunctionSignatureDto? FunctionSignature { get; set; }
    public int TotalPoints { get; set; }
    public int PassPoints { get; set; }
    public int? MaxAttempts { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public ContentVisibility Visibility { get; set; }
    public bool IsScheduled { get; set; }
    public DateTime? AvailableFrom { get; set; }
    public DateTime? AvailableUntil { get; set; }
    public bool HasStarterCode { get; set; }

    public List<LabStarterFileDto> StarterFiles { get; set; } = [];
    public List<LabAttachmentDto> Attachments { get; set; } = [];
    public List<LabTestCaseDto> TestCases { get; set; } = [];
}

public class LabTestCaseDto
{
    public Guid? Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Input { get; set; }
    public string ExpectedOutput { get; set; } = string.Empty;
    public bool IsHidden { get; set; }
    public int PointsWeight { get; set; } = 10;
    public int OrderIndex { get; set; }
}

public class LabStarterFileDto
{
    public Guid? Id { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string? Content { get; set; }
    public bool IsReadOnly { get; set; }
    public int OrderIndex { get; set; }
}

public class LabAttachmentDto
{
    public Guid? Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public AttachmentType Type { get; set; } = AttachmentType.ExternalUrl;
    public string Url { get; set; } = string.Empty;
    public long? FileSizeBytes { get; set; }
    public int OrderIndex { get; set; }
}
