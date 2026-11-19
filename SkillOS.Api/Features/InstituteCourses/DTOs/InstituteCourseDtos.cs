using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class InstituteCourseTableRowDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string CourseCode { get; set; } = string.Empty;
    public string? DepartmentName { get; set; }
    public int? FieldOfStudyId { get; set; }
    public int Semester { get; set; }
    public decimal? Credits { get; set; }
    public int TotalModules { get; set; }
    public int TotalLabs { get; set; }
    public int TotalResources { get; set; }
    public int TotalAssignments { get; set; }
    public bool IsActive { get; set; }
}

public class CourseContentManagerDetailDto
{
    public Guid CourseId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string CourseCode { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public int Semester { get; set; }
    public bool IsActive { get; set; }

    public int TotalModules { get; set; }
    public int TotalLabs { get; set; }
    public int TotalResources { get; set; }
    public int TotalAssignments { get; set; }

    public int CourseProgressPercentage { get; set; }
    public int CompletedModulesCount { get; set; }

    // Lab submission overview metrics
    public int TotalSubmissions { get; set; }
    public int GradedSubmissions { get; set; }
    public int PendingReviewSubmissions { get; set; }
    public int NeedsAttentionSubmissions { get; set; }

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
    public List<ModuleLessonOptionDto> Lessons { get; set; } = [];
}

public class ModuleLessonOptionDto
{
    public Guid LessonId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string LessonNumber { get; set; } = string.Empty;
    public int OrderIndex { get; set; }
    public bool HasLab { get; set; }
}

public class LessonLabItemDto
{
    public Guid LessonId { get; set; }
    public Guid? LabId { get; set; }
    public string LabNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    /// <summary>Display label: the lab category's name, or the lesson type when there is no lab.</summary>
    public string Type { get; set; } = "Guided";
    public string? LabContent { get; set; }

    // Typed values for the edit form — null when the lesson has no lab.
    public LabCategory? Category { get; set; }
    public LabSubmissionType? SubmissionType { get; set; }
    public LabRuntimeLanguage? RuntimeLanguage { get; set; }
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
    public string Title { get; set; } = string.Empty;
    public int TotalPoints { get; set; }
    public string? DueDate { get; set; }
}

public class ResourceItemDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Type { get; set; } = "File";
    public string Url { get; set; } = string.Empty;
}

public class CourseLabDetailDto
{
    public Guid LabId { get; set; }
    public Guid LessonId { get; set; }
    public string LabCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public LabCategory Category { get; set; }
    public string LabContent { get; set; } = string.Empty;
    public LabSubmissionType SubmissionType { get; set; }
    public LabRuntimeLanguage RuntimeLanguage { get; set; }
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


public class DepartmentOptionDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
}
