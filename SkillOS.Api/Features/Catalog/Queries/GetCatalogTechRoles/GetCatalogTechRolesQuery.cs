using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Catalog.DTOs;

namespace SkillOS.Api.Features.Catalog.Queries.GetCatalogTechRoles;

public record GetCatalogTechRolesQuery : IRequest<ErrorOr<TechRolesCatalogResponse>>;
