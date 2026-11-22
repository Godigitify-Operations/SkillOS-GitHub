using System;
using System.Collections.Generic;
using System.Linq;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Persistance.Interfaces;
using SkillOS.Api.Features.TechRoles.DTOs;

namespace SkillOS.Api.Features.TechRoles.Queries.GetTechRoles;

public class GetTechRolesHandler : IRequestHandler<GetTechRolesQuery, ErrorOr<TechRolesResponseDto>>
{
    private readonly ITechRoleRepository _techRoles;

    public GetTechRolesHandler(ITechRoleRepository techRoles)
    {
        _techRoles = techRoles;
    }

    public async Task<ErrorOr<TechRolesResponseDto>> Handle(
        GetTechRolesQuery request,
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

        return new TechRolesResponseDto
        {
            Roles = targetRoles,
            Categories = roleCategories
        };
    }
}
