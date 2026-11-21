using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Catalog.Queries.GetCatalogInstitutions;

public class GetCatalogInstitutionsRequest
{
    public string? Q { get; set; }
    public int Limit { get; set; } = 30;
}
