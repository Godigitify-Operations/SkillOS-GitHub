using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Catalog.DTOs;

namespace SkillOS.Api.Features.Catalog.Queries.GetCatalogInstitutions;

public record GetCatalogInstitutionsQuery(string? Query, int Limit = 30) : IRequest<ErrorOr<InstitutionsCatalogResponse>>;
