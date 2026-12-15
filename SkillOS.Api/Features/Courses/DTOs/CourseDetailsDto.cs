namespace SkillOS.Api.Features.Courses.DTOs;

public class CourseDetailsDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public int? CategoryCode { get; set; }
    public string DifficultyLevel { get; set; } = string.Empty;
    public string? BadgeText { get; set; }
    public int DurationWeeks { get; set; }
    public int TotalHours { get; set; }
    public int TotalModules { get; set; }
    public int TotalLessons { get; set; }
    public decimal BasePrice { get; set; }
    public decimal DiscountedPrice { get; set; }
    public int DiscountPercentage { get; set; }
    public DateTime? DiscountExpiresAt { get; set; }
    public string? ThumbnailUrl { get; set; }
    public string? PreviewVideoUrl { get; set; }
    public string? PreviewVideoDuration { get; set; }
    public decimal AverageRating { get; set; }
    public int TotalRatings { get; set; }
    public int TotalLearners { get; set; }
    public bool IsUniversityCourse { get; set; }
    public string? UniversityName { get; set; }
    public string? ProgrammeName { get; set; }
    public string? CourseCode { get; set; }
    public int? Semester { get; set; }
    public decimal? Credits { get; set; }
    public List<string> RelatedTopics { get; set; } = new();

    public InstructorDto? Instructor { get; set; }
    public List<CourseHighlightDto> WhatYouWillLearn { get; set; } = new();
    public List<CourseHighlightDto> TargetAudience { get; set; } = new();
    public List<CareerOutcomeDto> CareerOutcomes { get; set; } = new();
    public List<ModuleDto> Modules { get; set; } = new();
    public List<ProjectDto> Projects { get; set; } = new();
    public List<ReviewDto> Reviews { get; set; } = new();
}

public class CourseHighlightDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? IconUrl { get; set; }
    public int OrderIndex { get; set; }
}

public class CareerOutcomeDto
{
    public Guid Id { get; set; }
    public string RoleTitle { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? AverageSalary { get; set; }
    public int OrderIndex { get; set; }
}

public class InstructorDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Bio { get; set; } = string.Empty;
    public string? AvatarUrl { get; set; }
    public bool IsVerified { get; set; }
    public string ExperienceYears { get; set; } = string.Empty;
    public string TotalCourses { get; set; } = string.Empty;
    public string TotalLearners { get; set; } = string.Empty;
}

public class ModuleDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? LessonCountSummary { get; set; }
    public int OrderIndex { get; set; }
    public List<LessonDto> Lessons { get; set; } = new();
}

public class LessonDto
{
    public Guid Id { get; set; }
    public string LessonNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string LessonType { get; set; } = string.Empty;
    public string DurationFormatted { get; set; } = string.Empty;
    public string? VideoUrl { get; set; }
    public bool IsFreePreview { get; set; }
    public int OrderIndex { get; set; }
}

public class ProjectDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? ThumbnailUrl { get; set; }
    public string? IconUrl { get; set; }
    public List<string> ToolsUsed { get; set; } = new();
    public int OrderIndex { get; set; }
}

public class ReviewDto
{
    public Guid Id { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public string AuthorSubtitle { get; set; } = string.Empty;
    public string? AuthorAvatarUrl { get; set; }
    public int Rating { get; set; }
    public string Comment { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

