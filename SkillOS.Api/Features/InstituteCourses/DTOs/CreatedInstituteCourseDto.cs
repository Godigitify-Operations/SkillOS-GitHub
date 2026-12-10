namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class CreatedInstituteCourseDto
{
    public Guid CourseId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string CourseCode { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public Guid? CohortId { get; set; }
    public string? CohortName { get; set; }
    public int Semester { get; set; }
    public decimal Credits { get; set; }
}
