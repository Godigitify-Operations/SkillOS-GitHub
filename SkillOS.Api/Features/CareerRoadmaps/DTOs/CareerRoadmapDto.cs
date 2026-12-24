namespace SkillOS.Api.Features.CareerRoadmaps.DTOs;

public class CareerRoadmapStageDto
{
    public Guid Id { get; set; }
    public int Order { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public List<string> SkillKeywords { get; set; } = new();
    public string? SearchQuery { get; set; }
    public string? CtaHref { get; set; }
    public Guid? CourseDetailId { get; set; }
}

public class CareerRoadmapDto
{
    public Guid Id { get; set; }
    public Guid? TechRoleId { get; set; }
    public string RoleTitle { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsDefault { get; set; }
    public List<CareerRoadmapStageDto> Stages { get; set; } = new();
}
