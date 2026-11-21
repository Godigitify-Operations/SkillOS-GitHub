using System.Collections.Generic;

namespace SkillOS.Api.Features.Catalog.DTOs;

public class InstitutionsCatalogResponse
{
    public string? Query { get; set; }
    public int Total { get; set; }
    public List<string> Institutions { get; set; } = new();
}
