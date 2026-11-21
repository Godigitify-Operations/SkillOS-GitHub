using System.Collections.Generic;

namespace SkillOS.Api.Features.Onboarding.DTOs;

public class RoleCategoryDto
{
    public string Category { get; set; } = string.Empty;
    public List<string> Roles { get; set; } = new();
}

public class OnboardingOptionsResponse
{
    public List<string> EducationStages { get; set; } = new();
    public Dictionary<string, List<string>> CoursesByStage { get; set; } = new();
    public List<string> TargetRoles { get; set; } = new();
    public List<RoleCategoryDto> RoleCategories { get; set; } = new();
    public List<string> LearningLanguages { get; set; } = new();
    public List<string> Skills { get; set; } = new();
    public List<string> TopInstitutions { get; set; } = new();
}
