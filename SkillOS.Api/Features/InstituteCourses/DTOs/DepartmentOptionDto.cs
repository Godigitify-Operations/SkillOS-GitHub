using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class DepartmentOptionDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public Guid UniversityId { get; set; }
}
