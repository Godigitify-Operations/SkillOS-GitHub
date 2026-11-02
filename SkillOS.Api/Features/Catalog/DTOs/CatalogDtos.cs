using System.Collections.Generic;
using SkillOS.Api.Features.Learners.DTOs;

namespace SkillOS.Api.Features.Catalog.DTOs;

public class CoursesCatalogResponse
{
    public string? Stage { get; set; }
    public List<string> Courses { get; set; } = new();
    public Dictionary<string, List<string>>? CoursesByStage { get; set; }
}

public class InstitutionsCatalogResponse
{
    public string? Query { get; set; }
    public int Total { get; set; }
    public List<string> Institutions { get; set; } = new();
}

public class TechRolesCatalogResponse
{
    public List<string> Roles { get; set; } = new();
    public List<RoleCategoryDto> Categories { get; set; } = new();
}
