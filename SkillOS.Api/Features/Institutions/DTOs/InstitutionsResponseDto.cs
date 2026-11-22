using System.Collections.Generic;

namespace SkillOS.Api.Features.Institutions.DTOs;

public class InstitutionsResponseDto
{
    public string? Query { get; set; }
    public int Total { get; set; }
    public List<string> Institutions { get; set; } = new();
}
