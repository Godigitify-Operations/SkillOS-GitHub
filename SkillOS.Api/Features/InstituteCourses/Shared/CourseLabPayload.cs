using SkillOS.Domain.Enum;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Shared;

/// <summary>Lab fields shared by create and update. Enums bind as integers.</summary>
public abstract class CourseLabPayload
{
    public string CourseSlug { get; set; } = string.Empty;
    public string LabCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public LabCategory Category { get; set; } = LabCategory.Guided;
    public string LabContent { get; set; } = string.Empty;
    public LabSubmissionType SubmissionType { get; set; } = LabSubmissionType.Code;
    public LabRuntimeLanguage RuntimeLanguage { get; set; } = LabRuntimeLanguage.JavaScript;
    public int TotalPoints { get; set; } = 100;
    public int PassPoints { get; set; } = 70;
    public int? MaxAttempts { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public ContentVisibility Visibility { get; set; } = ContentVisibility.VisibleToStudents;
    public DateTime? AvailableFrom { get; set; }
    public DateTime? AvailableUntil { get; set; }

    /// <summary>Null leaves the existing rows unchanged; a list replaces them.</summary>
    public List<LabStarterFileDto>? StarterFiles { get; set; }
    public List<LabAttachmentDto>? Attachments { get; set; }
    public List<LabTestCaseDto>? TestCases { get; set; }
}
