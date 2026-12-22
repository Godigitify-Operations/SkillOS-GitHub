using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Courses.DTOs;

public class CreatedCourseDto
{
    public Guid CourseId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? CourseCode { get; set; }
}

public class CourseHighlightInputDto
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? IconBlob { get; set; }
}

public class CourseCareerOutcomeInputDto
{
    public string RoleTitle { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? AverageSalary { get; set; }
}

public class CourseProjectInputDto
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? ThumbnailUrl { get; set; }
    public List<string> ToolsUsed { get; set; } = [];
}

public class CourseInstructorInputDto
{
    public string Name { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Bio { get; set; } = string.Empty;
    public string? AvatarBlob { get; set; }
    public bool IsVerified { get; set; } = true;
    public string ExperienceYears { get; set; } = string.Empty;
    public string TotalCourses { get; set; } = string.Empty;
    public string TotalLearners { get; set; } = string.Empty;
    public string? Email { get; set; }
}

public class AdminCourseDetailDto
{
    public Guid CourseId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? CourseCode { get; set; }
    public string Subtitle { get; set; } = string.Empty;
    public CourseCategory? Category { get; set; }
    public CourseDifficulty DifficultyLevel { get; set; }
    public CourseLanguage Language { get; set; }
    public string? BadgeText { get; set; }
    public int DurationWeeks { get; set; }
    public int TotalHours { get; set; }
    public decimal BasePrice { get; set; }
    public decimal DiscountedPrice { get; set; }
    public DateTime? DiscountExpiresAt { get; set; }
    public string ThumbnailBlob { get; set; } = string.Empty;
    public string? ThumbnailUrl { get; set; }
    public string PreviewVideoBlob { get; set; } = string.Empty;
    public string? PreviewVideoUrl { get; set; }
    public string? PreviewVideoDuration { get; set; }
    public bool IsPublished { get; set; }
    public List<string> RelatedTopics { get; set; } = [];
    public Guid InstructorId { get; set; }
    public InstructorDto? Instructor { get; set; }
    public List<CourseHighlightInputDto> WhatYouWillLearn { get; set; } = [];
    public List<CourseHighlightInputDto> TargetAudience { get; set; } = [];
    public List<CourseCareerOutcomeInputDto> CareerOutcomes { get; set; } = [];
    public List<CourseProjectInputDto> Projects { get; set; } = [];
}
