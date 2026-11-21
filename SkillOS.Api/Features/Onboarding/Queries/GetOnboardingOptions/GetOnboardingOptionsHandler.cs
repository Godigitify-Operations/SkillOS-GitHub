using System;
using System.Collections.Generic;
using System.Linq;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Persistance.Interfaces;
using SkillOS.Api.Features.Onboarding.DTOs;

namespace SkillOS.Api.Features.Onboarding.Queries.GetOnboardingOptions;

public class GetOnboardingOptionsHandler : IRequestHandler<GetOnboardingOptionsQuery, ErrorOr<OnboardingOptionsResponse>>
{
    private readonly ICourseRepository _courses;
    private readonly ITechRoleRepository _techRoles;
    private readonly IInstitutionRepository _institutions;

    public static readonly List<string> MasterStages = new()
    {
        "School",
        "Diploma",
        "Undergraduate",
        "Postgraduate",
        "Working Professional",
        "Career Switcher",
        "Other"
    };

    public static readonly List<string> MasterLanguages = new()
    {
        "English (Professional)",
        "Hinglish (Hindi + English Mix)",
        "Hindi (हिंदी)",
        "Other"
    };

    public static readonly List<string> MasterSkills = new()
    {
        "C++",
        "Python",
        "React",
        "JavaScript",
        "Java",
        "TypeScript",
        "Node.js",
        "Next.js",
        "SQL",
        "Go",
        "HTML / CSS",
        "Git",
        "Docker",
        "Rust"
    };

    public GetOnboardingOptionsHandler(
        ICourseRepository courses,
        ITechRoleRepository techRoles,
        IInstitutionRepository institutions)
    {
        _courses = courses;
        _techRoles = techRoles;
        _institutions = institutions;
    }

    public async Task<ErrorOr<OnboardingOptionsResponse>> Handle(
        GetOnboardingOptionsQuery request,
        CancellationToken cancellationToken)
    {
        // 1. Education stages
        var stages = MasterStages.ToList();

        // 2. Courses by stage from database
        var coursesByStage = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);
        var dbCourses = await _courses.Get()
            .Where(c => !c.IsDeleted && c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .ToListAsync(cancellationToken);

        foreach (var group in dbCourses.GroupBy(c => c.Stage, StringComparer.OrdinalIgnoreCase))
        {
            var list = group.Select(c => c.Name).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            if (!list.Contains("Other", StringComparer.OrdinalIgnoreCase))
            {
                list.Add("Other");
            }
            coursesByStage[group.Key] = list;
        }

        // Ensure every known stage has at least an entry
        foreach (var stg in stages)
        {
            if (!coursesByStage.ContainsKey(stg))
            {
                coursesByStage[stg] = new List<string> { "Other" };
            }
        }

        // 3. Tech roles from database
        var roleCategories = new List<RoleCategoryDto>();
        var dbRoles = await _techRoles.Get()
            .Where(r => !r.IsDeleted && r.IsActive)
            .OrderBy(r => r.DisplayOrder)
            .ToListAsync(cancellationToken);

        foreach (var group in dbRoles.GroupBy(r => r.Category))
        {
            var catRoles = group.Select(r => r.Title).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            roleCategories.Add(new RoleCategoryDto
            {
                Category = group.Key,
                Roles = catRoles
            });
        }

        var targetRoles = dbRoles
            .Select(r => r.Title)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (!targetRoles.Contains("Other", StringComparer.OrdinalIgnoreCase))
        {
            targetRoles.Add("Other");
        }

        // 4. Top Institutions from database
        var dbInstitutions = await _institutions.Get()
            .Where(i => !i.IsDeleted && i.IsActive)
            .OrderBy(i => i.DisplayOrder)
            .Take(80)
            .ToListAsync(cancellationToken);

        var topInstitutions = dbInstitutions.Select(i =>
            !string.IsNullOrWhiteSpace(i.ShortName) && i.ShortName != i.Name
                ? $"{i.ShortName} ({i.Name})"
                : i.Name
        ).ToList();

        if (!topInstitutions.Contains("Other", StringComparer.OrdinalIgnoreCase))
        {
            topInstitutions.Add("Other");
        }

        return new OnboardingOptionsResponse
        {
            EducationStages = stages,
            CoursesByStage = coursesByStage,
            TargetRoles = targetRoles,
            RoleCategories = roleCategories,
            LearningLanguages = MasterLanguages.ToList(),
            Skills = MasterSkills.ToList(),
            TopInstitutions = topInstitutions
        };
    }
}
