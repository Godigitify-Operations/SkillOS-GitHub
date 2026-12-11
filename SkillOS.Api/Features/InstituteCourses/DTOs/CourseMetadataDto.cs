namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class CourseMetadataDto
{
    public List<LookupOptionDto> Categories { get; set; } = new();
    public List<LookupOptionDto> Difficulties { get; set; } = new();
    public List<LookupOptionDto> Languages { get; set; } = new();
    public List<InstructorOptionDto> Instructors { get; set; } = new();
}

public class LookupOptionDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
}

public class InstructorOptionDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
}
