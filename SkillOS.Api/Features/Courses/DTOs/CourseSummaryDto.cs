namespace SkillOS.Api.Features.Courses.DTOs;

public class CourseSummaryDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? CourseCode { get; set; }
    public string Subtitle { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Language { get; set; } = "ENGLISH";
    public string DifficultyLevel { get; set; } = string.Empty;
    public string? BadgeText { get; set; }
    public int DurationWeeks { get; set; }
    public int TotalHours { get; set; }
    public int TotalModules { get; set; }
    public int TotalLessons { get; set; }
    public decimal BasePrice { get; set; }
    public decimal DiscountedPrice { get; set; }
    public string? ThumbnailUrl { get; set; }
    public decimal AverageRating { get; set; }
    public int TotalRatings { get; set; }
    public int TotalLearners { get; set; }
    public string? InstructorName { get; set; }
}

