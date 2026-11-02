using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Catalog.DTOs;
using SkillOS.Persistance;
using SkillOS.Persistance.Seeding;

namespace SkillOS.Api.Features.Catalog.Queries;

public class GetCatalogInstitutionsHandler : IRequestHandler<GetCatalogInstitutionsQuery, ErrorOr<InstitutionsCatalogResponse>>
{
    private readonly ApplicationDbContext _dbContext;

    public GetCatalogInstitutionsHandler(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<ErrorOr<InstitutionsCatalogResponse>> Handle(
        GetCatalogInstitutionsQuery request,
        CancellationToken cancellationToken)
    {
        var limit = request.Limit <= 0 ? 30 : Math.Min(request.Limit, 100);
        var q = request.Query?.Trim().ToLower() ?? "";

        var queryable = _dbContext.Institutions
            .AsNoTracking()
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

        var list = new List<string>();

        if (dbResults.Count > 0)
        {
            list = dbResults.Select(i =>
                !string.IsNullOrWhiteSpace(i.ShortName) && i.ShortName != i.Name
                    ? $"{i.ShortName} ({i.Name})"
                    : i.Name
            ).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        }
        else
        {
            // Only fallback to backend JSON file if database table is completely unseeded
            var isTableEmpty = !await _dbContext.Institutions.IgnoreQueryFilters().AnyAsync(cancellationToken);
            if (isTableEmpty)
            {
                var dataDir = CatalogDatabaseSeeder.GetDataDirectory();
                if (dataDir != null)
                {
                    var instFile = Path.Combine(dataDir, "institutions.json");
                    if (File.Exists(instFile))
                    {
                        var json = await File.ReadAllTextAsync(instFile, cancellationToken);
                        using var doc = JsonDocument.Parse(json);
                        foreach (var element in doc.RootElement.EnumerateArray())
                        {
                            var name = element.GetProperty("name").GetString() ?? "";
                            var shortName = element.TryGetProperty("shortName", out var sn) ? sn.GetString() : null;
                            var code = element.TryGetProperty("code", out var cd) ? cd.GetString() : null;
                            var state = element.TryGetProperty("state", out var st) ? st.GetString() : null;

                            var matches = string.IsNullOrEmpty(q) ||
                                          name.ToLower().Contains(q) ||
                                          (shortName != null && shortName.ToLower().Contains(q)) ||
                                          (code != null && code.ToLower().Contains(q)) ||
                                          (state != null && state.ToLower().Contains(q));

                            if (matches)
                            {
                                var label = !string.IsNullOrWhiteSpace(shortName) && shortName != name
                                    ? $"{shortName} ({name})"
                                    : name;
                                list.Add(label);
                                if (list.Count >= limit) break;
                            }
                        }
                        total = list.Count;
                    }
                }
            }
        }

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
