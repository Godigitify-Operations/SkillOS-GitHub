using System;
using System.Collections.Generic;
using System.Linq;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Catalog.DTOs;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Catalog.Queries;

public class GetCatalogInstitutionsHandler : IRequestHandler<GetCatalogInstitutionsQuery, ErrorOr<InstitutionsCatalogResponse>>
{
    private readonly IInstitutionRepository _institutions;

    public GetCatalogInstitutionsHandler(IInstitutionRepository institutions)
    {
        _institutions = institutions;
    }

    public async Task<ErrorOr<InstitutionsCatalogResponse>> Handle(
        GetCatalogInstitutionsQuery request,
        CancellationToken cancellationToken)
    {
        var limit = request.Limit <= 0 ? 30 : Math.Min(request.Limit, 100);
        var q = request.Query?.Trim().ToLower() ?? "";

        var queryable = _institutions.Get()
            .Where(i => !i.IsDeleted && i.IsActive);

        if (!string.IsNullOrEmpty(q))
        {
            if (q.Length == 1)
            {
                // For single-character queries, match on Name, ShortName, or Code to ensure relevant colleges appear
                queryable = queryable.Where(i =>
                    i.Name.ToLower().StartsWith(q) ||
                    (i.ShortName != null && i.ShortName.ToLower().StartsWith(q)) ||
                    (i.Code != null && i.Code.ToLower().StartsWith(q)) ||
                    i.Name.ToLower().Contains(q) ||
                    (i.ShortName != null && i.ShortName.ToLower().Contains(q)));
            }
            else
            {
                queryable = queryable.Where(i =>
                    i.Name.ToLower().Contains(q) ||
                    (i.ShortName != null && i.ShortName.ToLower().Contains(q)) ||
                    (i.Code != null && i.Code.ToLower().Contains(q)) ||
                    (i.State != null && i.State.ToLower().Contains(q)) ||
                    (i.City != null && i.City.ToLower().Contains(q)) ||
                    (i.Aliases != null && i.Aliases.ToLower().Contains(q)));
            }
        }

        var total = await queryable.CountAsync(cancellationToken);

        var dbResults = await queryable
            .OrderBy(i => i.DisplayOrder)
            .Take(limit * 2)
            .ToListAsync(cancellationToken);

        // Sort so that institutions starting with the query appear first
        var sortedResults = dbResults;
        if (!string.IsNullOrEmpty(q))
        {
            sortedResults = dbResults
                .OrderByDescending(i =>
                    (i.ShortName != null && i.ShortName.StartsWith(q, StringComparison.OrdinalIgnoreCase)) ||
                    i.Name.StartsWith(q, StringComparison.OrdinalIgnoreCase))
                .ThenBy(i => i.DisplayOrder)
                .Take(limit)
                .ToList();
        }

        var list = sortedResults.Select(i =>
            !string.IsNullOrWhiteSpace(i.ShortName) && i.ShortName != i.Name
                ? $"{i.ShortName} ({i.Name})"
                : i.Name
        ).Distinct(StringComparer.OrdinalIgnoreCase).ToList();

        return new InstitutionsCatalogResponse
        {
            Query = request.Query,
            Total = total,
            Institutions = list
        };
    }
}
