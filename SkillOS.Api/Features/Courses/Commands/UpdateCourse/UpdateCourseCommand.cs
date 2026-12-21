using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Courses.Commands.UpdateCourse;

public class UpdateCourseCommand : ISkillOsCourseCommand, IRequest<ErrorOr<CreatedCourseDto>>
{
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? CourseCode { get; set; }
    public string Subtitle { get; set; } = string.Empty;
    public CourseCategory Category { get; set; } = CourseCategory.ArtificialIntelligence;
    public CourseDifficulty DifficultyLevel { get; set; } = CourseDifficulty.Intermediate;
    public CourseLanguage Language { get; set; } = CourseLanguage.English;
    public string? BadgeText { get; set; }
    public int DurationWeeks { get; set; } = 12;
    public int TotalHours { get; set; } = 40;
    public decimal BasePrice { get; set; }
    public decimal DiscountedPrice { get; set; }
    public DateTime? DiscountExpiresAt { get; set; }
    public string? ThumbnailBlob { get; set; }
    public string? PreviewVideoBlob { get; set; }
    public string? PreviewVideoDuration { get; set; }
    public bool IsPublished { get; set; } = true;
    public List<string> RelatedTopics { get; set; } = [];
    public Guid? InstructorId { get; set; }
    public CourseInstructorInputDto? NewInstructor { get; set; }
    public List<CourseHighlightInputDto> WhatYouWillLearn { get; set; } = [];
    public List<CourseHighlightInputDto> TargetAudience { get; set; } = [];
    public List<CourseCareerOutcomeInputDto> CareerOutcomes { get; set; } = [];
    public List<CourseProjectInputDto> Projects { get; set; } = [];
}
