using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Commands;

public class CreateCourseLabCommand : IRequest<ErrorOr<CourseLabDetailDto>>
{
    public string CourseSlug { get; set; } = string.Empty;
    public Guid? ModuleId { get; set; }
    public Guid? LessonId { get; set; }
    public string LabCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public string Category { get; set; } = "Guided"; // Guided, Practice, Project
    public string LabContent { get; set; } = string.Empty;
    public string SubmissionType { get; set; } = "Code"; // Code, File, Link
    public LabRuntimeLanguage RuntimeLanguage { get; set; } = LabRuntimeLanguage.JavaScript;
    public int TotalPoints { get; set; } = 100;
    public int PassPoints { get; set; } = 70;
    public int? MaxAttempts { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public string Visibility { get; set; } = "VisibleToStudents"; // VisibleToStudents, Draft, Hidden
    public bool IsScheduled { get; set; }
    public DateTime? AvailableFrom { get; set; }
    public DateTime? AvailableUntil { get; set; }
    public bool HasStarterCode { get; set; }

    public List<LabStarterFileDto> StarterFiles { get; set; } = [];
    public List<LabAttachmentDto> Attachments { get; set; } = [];
    public List<LabTestCaseDto> TestCases { get; set; } = [];
}

