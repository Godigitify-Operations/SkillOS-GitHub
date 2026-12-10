using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateInstituteCourse;

public class CreateInstituteCourseCommand : IRequest<ErrorOr<CreatedInstituteCourseDto>>
{
    public string Title { get; set; } = string.Empty;
    public string CourseCode { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public Guid? CohortId { get; set; }
    public int Semester { get; set; }
    public decimal Credits { get; set; } = 4.0m;
    public string? Subtitle { get; set; }
    public CourseCategory Category { get; set; } = CourseCategory.ArtificialIntelligence;
    public CourseDifficulty DifficultyLevel { get; set; } = CourseDifficulty.Intermediate;
    public CourseLanguage Language { get; set; } = CourseLanguage.English;
    public int DurationWeeks { get; set; } = 16;
    public int TotalHours { get; set; } = 60;
    public string? InitialModuleName { get; set; }
    public bool IsSkillOsCourse { get; set; }
}
