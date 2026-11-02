using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Catalog.DTOs;
using SkillOS.Api.Features.Learners.DTOs;
using SkillOS.Persistance;
using SkillOS.Persistance.Seeding;

namespace SkillOS.Api.Features.Catalog.Queries;

public class GetCatalogTechRolesHandler : IRequestHandler<GetCatalogTechRolesQuery, ErrorOr<TechRolesCatalogResponse>>
{
    private readonly ApplicationDbContext _dbContext;

    public GetCatalogTechRolesHandler(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<ErrorOr<TechRolesCatalogResponse>> Handle(
        GetCatalogTechRolesQuery request,
        CancellationToken cancellationToken)
    {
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
            var isTableEmpty = !await _dbContext.TechRoles.IgnoreQueryFilters().AnyAsync(cancellationToken);
            if (isTableEmpty)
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

        return new TechRolesCatalogResponse
        {
            Roles = targetRoles,
            Categories = roleCategories
        };
    }
}
