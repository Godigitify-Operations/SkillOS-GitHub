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

        // Enforce minimum query length to avoid full table scans across 50,000+ rows
        if (!string.IsNullOrEmpty(q) && q.Length < 2)
        {
            return new InstitutionsCatalogResponse
            {
                Query = request.Query,
                Total = 0,
                Institutions = new List<string> { "Other" }
            };
        }

        var queryable = _institutions.Get()
            .Where(i => !i.IsDeleted && i.IsActive);

        if (!string.IsNullOrEmpty(q))
        {
            queryable = queryable.Where(i =>
                i.Name.ToLower().Contains(q) ||
                (i.ShortName != null && i.ShortName.ToLower().Contains(q)) ||
                (i.Code != null && i.Code.ToLower().Contains(q)) ||
                (i.State != null && i.State.ToLower().Contains(q)) ||
                (i.City != null && i.City.ToLower().Contains(q)) ||
                (i.Aliases != null && i.Aliases.ToLower().Contains(q)));
        }

        var total = await queryable.CountAsync(cancellationToken);

        var dbResults = await queryable
            .OrderBy(i => i.DisplayOrder)
            .Take(limit)
            .ToListAsync(cancellationToken);

        var list = dbResults.Select(i =>
            !string.IsNullOrWhiteSpace(i.ShortName) && i.ShortName != i.Name
                ? $"{i.ShortName} ({i.Name})"
                : i.Name
        ).Distinct(StringComparer.OrdinalIgnoreCase).ToList();

        if (!list.Contains("Other", StringComparer.OrdinalIgnoreCase))
        {
            list.Add("Other");
        }

        return new InstitutionsCatalogResponse
        {
            Query = request.Query,
            Total = total,
            Institutions = list
        };
    }
}
