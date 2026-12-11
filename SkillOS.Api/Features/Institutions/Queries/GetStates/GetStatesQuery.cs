using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Institutions.DTOs;

namespace SkillOS.Api.Features.Institutions.Queries.GetStates;

public sealed record GetStatesQuery(string? Q = null, int Limit = 200) : IRequest<ErrorOr<StatesResponseDto>>;
