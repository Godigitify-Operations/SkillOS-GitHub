using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Learners.Commands;
using SkillOS.Api.Features.Learners.DTOs;
using SkillOS.Persistance;
using SkillOS.Persistance.Seeding;

namespace SkillOS.Api.Features.Learners.Queries;

public class GetOnboardingOptionsHandler : IRequestHandler<GetOnboardingOptionsQuery, ErrorOr<OnboardingOptionsResponse>>
{
    private readonly ApplicationDbContext _dbContext;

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
        "Telugu (తెలుగు)",
        "Tamil (தமிழ்)",
        "Kannada (ಕನ್ನಡ)",
        "Marathi (मराठी)",
        "Bengali (বাংলা)",
        "Other"
    };

    public GetOnboardingOptionsHandler(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<ErrorOr<OnboardingOptionsResponse>> Handle(
        GetOnboardingOptionsQuery request,
        CancellationToken cancellationToken)
    {
        // 1. Education stages
        var stages = MasterStages.ToList();

        // 2. Courses by stage from database (with fallback to backend seeding json)
        var coursesByStage = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);
        var dbCourses = await _dbContext.Courses
            .AsNoTracking()
            .Where(c => !c.IsDeleted && c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .ToListAsync(cancellationToken);

        if (dbCourses.Count > 0)
        {
            foreach (var group in dbCourses.GroupBy(c => c.Stage, StringComparer.OrdinalIgnoreCase))
            {
                var list = group.Select(c => c.Name).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                if (!list.Contains("Other", StringComparer.OrdinalIgnoreCase))
                {
                    list.Add("Other");
                }
                coursesByStage[group.Key] = list;
            }
        }
        else
        {
            var isCoursesTableEmpty = !await _dbContext.Courses.IgnoreQueryFilters().AnyAsync(cancellationToken);
            if (isCoursesTableEmpty)
            {
                var dataDir = CatalogDatabaseSeeder.GetDataDirectory();
                if (dataDir != null)
                {
                    var coursesFile = Path.Combine(dataDir, "courses.json");
                    if (File.Exists(coursesFile))
                    {
                        var json = await File.ReadAllTextAsync(coursesFile, cancellationToken);
                        var raw = JsonSerializer.Deserialize<Dictionary<string, List<string>>>(json);
                        if (raw != null)
                        {
                            foreach (var (k, v) in raw)
                            {
                                var list = v.ToList();
                                if (!list.Contains("Other", StringComparer.OrdinalIgnoreCase))
                                {
                                    list.Add("Other");
                                }
                                coursesByStage[k] = list;
                            }
                        }
                    }
                }
            }
        }

        // Ensure every known stage has at least an entry
        foreach (var stg in stages)
        {
            if (!coursesByStage.ContainsKey(stg))
            {
                coursesByStage[stg] = new List<string> { "Other" };
            }
        }

        // 3. Tech roles from database (with fallback to backend seeding json)
        var roleCategories = new List<RoleCategoryDto>();
        var targetRoles = new List<string>();

        var dbRoles = await _dbContext.TechRoles
            .AsNoTracking()
            .Where(r => !r.IsDeleted && r.IsActive)
            .OrderBy(r => r.DisplayOrder)
            .ToListAsync(cancellationToken);

        if (dbRoles.Count > 0)
        {
            foreach (var group in dbRoles.GroupBy(r => r.Category))
            {
                var catRoles = group.Select(r => r.Title).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                roleCategories.Add(new RoleCategoryDto
                {
                    Category = group.Key,
                    Roles = catRoles
                });
            }

            targetRoles = dbRoles
                .Select(r => r.Title)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
        }
        else
        {
            var isRolesTableEmpty = !await _dbContext.TechRoles.IgnoreQueryFilters().AnyAsync(cancellationToken);
            if (isRolesTableEmpty)
            {
                var dataDir = CatalogDatabaseSeeder.GetDataDirectory();
                if (dataDir != null)
                {
                    var rolesFile = Path.Combine(dataDir, "roles.json");
                    if (File.Exists(rolesFile))
                    {
                        var json = await File.ReadAllTextAsync(rolesFile, cancellationToken);
                        using var doc = JsonDocument.Parse(json);
                        foreach (var element in doc.RootElement.EnumerateArray())
                        {
                            var category = element.GetProperty("category").GetString() ?? "General";
                            var rolesList = new List<string>();
                            if (element.TryGetProperty("roles", out var rolesArr))
                            {
                                foreach (var r in rolesArr.EnumerateArray())
                                {
                                    var rStr = r.GetString();
                                    if (!string.IsNullOrWhiteSpace(rStr))
                                    {
                                        rolesList.Add(rStr);
                                    }
                                }
                            }

                            roleCategories.Add(new RoleCategoryDto
                            {
                                Category = category,
                                Roles = rolesList
                            });
                            targetRoles.AddRange(rolesList);
                        }
                        targetRoles = targetRoles.Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                    }
                }
            }
        }

        if (!targetRoles.Contains("Other", StringComparer.OrdinalIgnoreCase))
        {
            targetRoles.Add("Other");
        }

        // 4. Top Institutions from database
        var topInstitutions = new List<string>();
        var dbInstitutions = await _dbContext.Institutions
            .AsNoTracking()
            .Where(i => !i.IsDeleted && i.IsActive)
            .OrderBy(i => i.DisplayOrder)
            .Take(80)
            .ToListAsync(cancellationToken);

        if (dbInstitutions.Count > 0)
        {
            topInstitutions = dbInstitutions.Select(i =>
                !string.IsNullOrWhiteSpace(i.ShortName) && i.ShortName != i.Name
                    ? $"{i.ShortName} ({i.Name})"
                    : i.Name
            ).ToList();
        }
        else
        {
            var isInstitutionsTableEmpty = !await _dbContext.Institutions.IgnoreQueryFilters().AnyAsync(cancellationToken);
            if (isInstitutionsTableEmpty)
            {
                var dataDir = CatalogDatabaseSeeder.GetDataDirectory();
                if (dataDir != null)
                {
                    var instFile = Path.Combine(dataDir, "institutions.json");
                    if (File.Exists(instFile))
                    {
                        var json = await File.ReadAllTextAsync(instFile, cancellationToken);
                        using var doc = JsonDocument.Parse(json);
                        var count = 0;
                        foreach (var element in doc.RootElement.EnumerateArray())
                        {
                            var name = element.GetProperty("name").GetString() ?? "";
                            var shortName = element.TryGetProperty("shortName", out var sn) ? sn.GetString() : null;
                            var label = !string.IsNullOrWhiteSpace(shortName) && shortName != name
                                ? $"{shortName} ({name})"
                                : name;
                            topInstitutions.Add(label);
                            if (++count >= 80) break;
                        }
                    }
                }
            }
        }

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
            TopInstitutions = topInstitutions
        };
    }
}
