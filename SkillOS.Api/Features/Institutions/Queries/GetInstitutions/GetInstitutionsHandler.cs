using System;
using System.Collections.Generic;
using System.Linq;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Persistance.Interfaces;
using SkillOS.Api.Features.Institutions.DTOs;

namespace SkillOS.Api.Features.Institutions.Queries.GetInstitutions;

public class GetInstitutionsHandler : IRequestHandler<GetInstitutionsQuery, ErrorOr<InstitutionsResponseDto>>
{
    private readonly IInstitutionRepository _institutions;

    public GetInstitutionsHandler(IInstitutionRepository institutions)
    {
        _institutions = institutions;
    }

    public async Task<ErrorOr<InstitutionsResponseDto>> Handle(
        GetInstitutionsQuery request,
        CancellationToken cancellationToken)
    {
        var limit = request.Limit <= 0 ? 30 : Math.Min(request.Limit, 100);
        var q = request.Q?.Trim().ToLower() ?? "";

        var queryable = _institutions.Get()
            .Where(i => !i.IsDeleted && i.IsActive);

        if (!string.IsNullOrEmpty(q))
        {
            if (q.Length == 1)
            {
                // One character: prefix match only, so the indexes are used.
                queryable = queryable.Where(i =>
                    i.Name.ToLower().StartsWith(q) ||
                    (i.ShortName != null && i.ShortName.ToLower().StartsWith(q)));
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

        var query = queryable;
        if (!string.IsNullOrEmpty(q))
        {
            query = query
                .OrderByDescending(i =>
                    i.Name.ToLower().StartsWith(q) ||
                    (i.ShortName != null && i.ShortName.ToLower().StartsWith(q)))
                .ThenBy(i => i.DisplayOrder);
        }
        else
        {
            query = query.OrderBy(i => i.DisplayOrder);
        }

        var dbResults = await query
            .Take(limit)
            .ToListAsync(cancellationToken);

        var list = dbResults.Select(i =>
            !string.IsNullOrWhiteSpace(i.ShortName) && i.ShortName != i.Name
                ? $"{i.ShortName} ({i.Name})"
                : i.Name
        ).Distinct(StringComparer.OrdinalIgnoreCase).ToList();

        return new InstitutionsResponseDto
        {
            Query = request.Q,
            Total = total,
            Institutions = list
        };
    }
}
