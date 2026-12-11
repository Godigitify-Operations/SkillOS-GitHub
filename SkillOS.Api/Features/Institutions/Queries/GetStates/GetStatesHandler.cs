using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Institutions.DTOs;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Institutions.Queries.GetStates;

public sealed class GetStatesHandler : IRequestHandler<GetStatesQuery, ErrorOr<StatesResponseDto>>
{
    private readonly IInstitutionRepository _institutions;

    public GetStatesHandler(IInstitutionRepository institutions)
    {
        _institutions = institutions;
    }

    public async Task<ErrorOr<StatesResponseDto>> Handle(
        GetStatesQuery request,
        CancellationToken cancellationToken)
    {
        var limit = Math.Clamp(request.Limit <= 0 ? 200 : request.Limit, 1, 500);
        var q = request.Q?.Trim().ToLower() ?? "";

        var queryable = _institutions.Get()
            .Where(i => !i.IsDeleted && i.IsActive && i.State != null && i.State != "")
            .Select(i => i.State!.Trim())
            .Distinct();

        if (!string.IsNullOrEmpty(q))
        {
            queryable = queryable.Where(s => s.ToLower().Contains(q));
        }

        var states = await queryable
            .OrderByDescending(s => !string.IsNullOrEmpty(q) && s.ToLower().StartsWith(q))
            .ThenBy(s => s)
            .Take(limit)
            .ToListAsync(cancellationToken);

        return new StatesResponseDto(states);
    }
}
