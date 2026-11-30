namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class CourseResourceDetailDto
{
    public Guid Id { get; set; }
    public Guid? LectureId { get; set; }
    public string? LectureTitle { get; set; }
    public Guid ModuleId { get; set; }
    public string ModuleTitle { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string ResourceType { get; set; } = "File";
    public string ResourceUrl { get; set; } = string.Empty;
    public long? FileSizeBytes { get; set; }
    public int OrderIndex { get; set; }
}
