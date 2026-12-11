using System.Collections.Generic;
using SkillOS.Api.Features.TechRoles.DTOs;

namespace SkillOS.Api.Features.Onboarding.DTOs;

public class OnboardingOptionsResponse
{
    public List<string> EducationStages { get; set; } = new();
    public Dictionary<string, List<string>> CoursesByStage { get; set; } = new();
    public List<string> TargetRoles { get; set; } = new();
    public List<RoleCategoryDto> RoleCategories { get; set; } = new();
    public List<string> LearningLanguages { get; set; } = new();
    public List<string> Skills { get; set; } = new();
    public List<string> TopInstitutions { get; set; } = new();
    public int MaxTargetRoles { get; set; } = 10;
}
