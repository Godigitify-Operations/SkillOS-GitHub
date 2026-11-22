using System.Collections.Generic;

namespace SkillOS.Api.Features.TechRoles.DTOs;

public class RoleCategoryDto
{
    public string Category { get; set; } = string.Empty;
    public List<string> Roles { get; set; } = new();
}

public class TechRolesResponseDto
{
    public List<string> Roles { get; set; } = new();
    public List<RoleCategoryDto> Categories { get; set; } = new();
}
