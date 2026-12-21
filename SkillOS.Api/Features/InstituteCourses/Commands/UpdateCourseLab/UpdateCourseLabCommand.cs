using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLab;

/// <summary>Replaces an existing lab's fields. The lab stays on its lesson.</summary>
public class UpdateCourseLabCommand : IRequest<ErrorOr<Success>>
{
    public Guid LabId { get; set; }
    public Guid? LectureId { get; set; }
    public string CourseSlug { get; set; } = string.Empty;
    public string LabCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public LabCategory Category { get; set; } = LabCategory.Guided;
    public string LabContent { get; set; } = string.Empty;
    public LabSubmissionType SubmissionType { get; set; } = LabSubmissionType.Code;
    public LabRuntimeLanguage? RuntimeLanguage { get; set; }
    public List<string> AllowedLanguages { get; set; } = [];
    public string? SetupSql { get; set; }
    public Dictionary<string, string>? RunnerTemplateOverrides { get; set; }
    public ProblemFunctionSignatureDto? FunctionSignature { get; set; }
    public int TotalPoints { get; set; } = 100;
    public int PassPoints { get; set; } = 70;
    public int? MaxAttempts { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public ContentVisibility Visibility { get; set; } = ContentVisibility.VisibleToStudents;
    public DateTime? AvailableFrom { get; set; }
    public DateTime? AvailableUntil { get; set; }

    public List<LabStarterFileDto>? StarterFiles { get; set; }
    public List<LabAttachmentDto>? Attachments { get; set; }
    public List<LabTestCaseDto>? TestCases { get; set; }
}
