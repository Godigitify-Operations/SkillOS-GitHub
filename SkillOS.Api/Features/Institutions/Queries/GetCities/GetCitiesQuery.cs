using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Institutions.DTOs;

namespace SkillOS.Api.Features.Institutions.Queries.GetCities;

public sealed record GetCitiesQuery(string? State = null, string? Q = null, int? Limit = null) : IRequest<ErrorOr<CitiesResponseDto>>;
