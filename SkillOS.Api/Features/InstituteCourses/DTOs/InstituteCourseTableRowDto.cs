using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class InstituteCourseTableRowDto
{
    public Guid Id { get; set; }
    public Guid? ProgrammeCourseId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string CourseCode { get; set; } = string.Empty;
    public string? DepartmentName { get; set; }
    public string? UniversityName { get; set; }
    public bool IsSkillOsCourse { get; set; }
    public int? FieldOfStudyId { get; set; }
    public int Semester { get; set; }
    public decimal? Credits { get; set; }
    public int TotalModules { get; set; }
    public int TotalLabs { get; set; }
    public int TotalResources { get; set; }
    public int TotalAssignments { get; set; }
    public bool IsActive { get; set; }
    public bool IsPublished { get; set; }
}
