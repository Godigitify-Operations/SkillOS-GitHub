using System.Collections.Generic;

namespace SkillOS.Api.Features.Catalog.DTOs;

public class CoursesCatalogResponse
{
    public string? Stage { get; set; }
    public List<string> Courses { get; set; } = new();
    public Dictionary<string, List<string>>? CoursesByStage { get; set; }
}
