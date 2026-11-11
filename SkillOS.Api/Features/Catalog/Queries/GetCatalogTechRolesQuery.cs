using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Catalog.DTOs;

namespace SkillOS.Api.Features.Catalog.Queries;

public record GetCatalogTechRolesQuery : IRequest<ErrorOr<TechRolesCatalogResponse>>;
