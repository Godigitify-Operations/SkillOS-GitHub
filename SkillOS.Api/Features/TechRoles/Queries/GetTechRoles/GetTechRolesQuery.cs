using ErrorOr;
using MediatR;
using SkillOS.Api.Features.TechRoles.DTOs;

namespace SkillOS.Api.Features.TechRoles.Queries.GetTechRoles;

public record GetTechRolesQuery : IRequest<ErrorOr<TechRolesResponseDto>>;
