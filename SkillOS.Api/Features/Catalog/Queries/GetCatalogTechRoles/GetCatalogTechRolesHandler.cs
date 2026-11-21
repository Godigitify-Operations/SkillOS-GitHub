using System;
using System.Collections.Generic;
using System.Linq;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Persistance.Interfaces;
using SkillOS.Api.Features.Catalog.DTOs;
using SkillOS.Api.Features.Onboarding.DTOs;

namespace SkillOS.Api.Features.Catalog.Queries.GetCatalogTechRoles;

public class GetCatalogTechRolesHandler : IRequestHandler<GetCatalogTechRolesQuery, ErrorOr<TechRolesCatalogResponse>>
{
    private readonly ITechRoleRepository _techRoles;

    public GetCatalogTechRolesHandler(ITechRoleRepository techRoles)
    {
        _techRoles = techRoles;
    }

    public async Task<ErrorOr<TechRolesCatalogResponse>> Handle(
        GetCatalogTechRolesQuery request,
        CancellationToken cancellationToken)
    {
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

        return new TechRolesCatalogResponse
        {
            Roles = targetRoles,
            Categories = roleCategories
        };
    }
}
