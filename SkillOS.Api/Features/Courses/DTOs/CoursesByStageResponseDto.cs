using System.Collections.Generic;

namespace SkillOS.Api.Features.Courses.DTOs;

/// <summary>Degree names (the <c>Course</c> entity) per education stage, for the onboarding pick-list.</summary>
public class CoursesByStageResponseDto
{
    public string? Stage { get; set; }
    public List<string> Courses { get; set; } = new();
    public Dictionary<string, List<string>>? CoursesByStage { get; set; }
}
