using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Institutions.DTOs;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Institutions.Queries.GetCities;

public sealed class GetCitiesHandler : IRequestHandler<GetCitiesQuery, ErrorOr<CitiesResponseDto>>
{
    private readonly IInstitutionRepository _institutions;
    private readonly IUniversityRepository _universities;

    public GetCitiesHandler(
        IInstitutionRepository institutions,
        IUniversityRepository universities)
    {
        _institutions = institutions;
        _universities = universities;
    }

    public async Task<ErrorOr<CitiesResponseDto>> Handle(
        GetCitiesQuery request,
        CancellationToken cancellationToken)
    {
        var state = request.State?.Trim().ToLower() ?? "";
        var q = request.Q?.Trim().ToLower() ?? "";

        var institutionQuery = _institutions.Get()
            .Where(i => !i.IsDeleted && i.IsActive && i.City != null && i.City != "");

        if (!string.IsNullOrEmpty(state))
        {
            institutionQuery = institutionQuery.Where(i => i.State != null && i.State.Trim().ToLower() == state);
        }

        var institutionCities = institutionQuery.Select(i => i.City!.Trim());

        var combined = string.IsNullOrEmpty(state)
            ? institutionCities.Union(
                _universities.Get()
                    .Where(u => !u.IsDeleted && u.IsActive && u.City != null && u.City != "")
                    .Select(u => u.City.Trim()))
            : institutionCities.Distinct();

        if (!string.IsNullOrEmpty(q))
        {
            combined = combined.Where(c => c.ToLower().Contains(q));
        }

        var ordered = combined
            .OrderByDescending(c => !string.IsNullOrEmpty(q) && c.ToLower().StartsWith(q))
            .ThenBy(c => c);

        var cities = request.Limit is > 0
            ? await ordered.Take(request.Limit.Value).ToListAsync(cancellationToken)
            : await ordered.ToListAsync(cancellationToken);

        return new CitiesResponseDto(cities);
    }
}
