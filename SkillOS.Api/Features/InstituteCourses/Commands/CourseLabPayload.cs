using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Commands;

/// <summary>
/// The lab fields shared by create and update. Enums bind as their integer values, like every other
/// enum on this API — there is no string-enum converter, so a name such as "python" is a 400.
/// </summary>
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

    /// <summary>
    /// Child collections replace what the lab holds. <c>null</c> means "leave unchanged" — on create
    /// that is the same as empty; on update it keeps the existing rows, so a form that does not edit
    /// test cases cannot erase them by omitting the field.
    /// </summary>
    public List<LabStarterFileDto>? StarterFiles { get; set; }
    public List<LabAttachmentDto>? Attachments { get; set; }
    public List<LabTestCaseDto>? TestCases { get; set; }
}
