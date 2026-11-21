using System.Collections.Generic;
using SkillOS.Api.Features.Onboarding.DTOs;

namespace SkillOS.Api.Features.Catalog.DTOs;

public class TechRolesCatalogResponse
{
    public List<string> Roles { get; set; } = new();
    public List<RoleCategoryDto> Categories { get; set; } = new();
}
