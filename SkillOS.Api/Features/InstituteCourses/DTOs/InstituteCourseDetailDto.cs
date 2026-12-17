using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class InstituteCourseDetailDto
{
    public Guid CourseId { get; set; }
    public Guid? ProgrammeCourseId { get; set; }
    public bool IsPublished { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string CourseCode { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public Guid? CohortId { get; set; }
    public string? CohortName { get; set; }
    public int Semester { get; set; }
    public decimal Credits { get; set; }
    public string? Subtitle { get; set; }
    public int? Category { get; set; }
    public int DifficultyLevel { get; set; }
    public int DurationWeeks { get; set; }
    public int TotalHours { get; set; }
    public string? ThumbnailBlob { get; set; }
    public string? ThumbnailUrl { get; set; }
    public bool IsActive { get; set; }

    public int TotalModules { get; set; }
    public int TotalLabs { get; set; }
    public int TotalResources { get; set; }
    public int TotalAssignments { get; set; }

    public int CourseProgressPercentage { get; set; }
    public int CompletedModulesCount { get; set; }

    public int TotalSubmissions { get; set; }
    public int GradedSubmissions { get; set; }
    public int PendingReviewSubmissions { get; set; }

    public List<ModuleContentDto> Modules { get; set; } = [];
}

public class ModuleContentDto
{
    public Guid ModuleId { get; set; }
    public string Title { get; set; } = string.Empty;
    public int OrderIndex { get; set; }
    public int TotalLabs { get; set; }
    public int TotalPoints { get; set; }

    public List<LessonLabItemDto> Labs { get; set; } = [];
    public List<AssignmentItemDto> Assignments { get; set; } = [];
    public List<ResourceItemDto> Resources { get; set; } = [];
    public List<ModuleLectureOptionDto> Lectures { get; set; } = [];
    public List<ModuleLessonOptionDto> Lessons { get; set; } = [];
}

public class ModuleLectureOptionDto
{
    public Guid LectureId { get; set; }
    public Guid LessonId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string LectureNumber { get; set; } = string.Empty;
    public string LessonNumber { get; set; } = string.Empty;
    public string DurationFormatted { get; set; } = string.Empty;
    public string? VideoBlob { get; set; }
    public bool IsFreePreview { get; set; }
    public int OrderIndex { get; set; }
    public bool HasLab { get; set; }
}

public class ModuleLessonOptionDto : ModuleLectureOptionDto
{
}

public class LessonLabItemDto
{
    public Guid ModuleId { get; set; }
    public Guid? LessonId { get; set; }
    public Guid? LabId { get; set; }
    public string LabNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    /// <summary>The lab category's name, or the lesson type when there is no lab.</summary>
    public string Type { get; set; } = "Guided";
    public string? LabContent { get; set; }

    // For the edit form; null when the lesson has no lab.
    public LabCategory? Category { get; set; }
    public LabSubmissionType? SubmissionType { get; set; }
    public LabRuntimeLanguage? RuntimeLanguage { get; set; }
    public List<string> AllowedLanguages { get; set; } = [];
    public string? SetupSql { get; set; }
    public Dictionary<string, string>? RunnerTemplateOverrides { get; set; }
    public ProblemFunctionSignatureDto? FunctionSignature { get; set; }
    public ContentVisibility? Visibility { get; set; }
    public int Points { get; set; }
    public int? PassPoints { get; set; }
    public int? MaxAttempts { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public DateTime? AvailableFrom { get; set; }
    public DateTime? AvailableUntil { get; set; }
    public int SubmittedCount { get; set; }
    public int TotalStudentsCount { get; set; }

    public List<LabStarterFileDto> StarterFiles { get; set; } = [];
    public List<LabAttachmentDto> Attachments { get; set; } = [];
    public List<LabTestCaseDto> TestCases { get; set; } = [];
}

public class AssignmentItemDto
{
    public Guid Id { get; set; }
    public Guid ModuleId { get; set; }
    public Guid? LessonId { get; set; }
    public string? LessonTitle { get; set; }
    public string AssignmentCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int TotalPoints { get; set; }
    public string? DueDate { get; set; }
    public DateTime? DueDateIso { get; set; }
    public ContentVisibility Visibility { get; set; } = ContentVisibility.VisibleToStudents;
    public int OrderIndex { get; set; }
    public int SubmittedCount { get; set; }
    public int TotalStudentsCount { get; set; }
}

public class ResourceItemDto
{
    public Guid Id { get; set; }
    public Guid? LectureId { get; set; }
    public string? LectureTitle { get; set; }
    public Guid? ModuleId { get; set; }
    public string? ModuleTitle { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Type { get; set; } = "File";
    public string Url { get; set; } = string.Empty;
    public string? DownloadUrl { get; set; }
    public long? FileSizeBytes { get; set; }
    public int OrderIndex { get; set; }
}
