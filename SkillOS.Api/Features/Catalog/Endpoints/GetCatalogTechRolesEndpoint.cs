using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.Catalog.DTOs;
using SkillOS.Api.Features.Catalog.Queries.GetCatalogTechRoles;

namespace SkillOS.Api.Features.Catalog.Endpoints;

public class GetCatalogTechRolesEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<TechRolesCatalogResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCatalogTechRolesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/catalog/tech-roles", "/api/learners/onboarding/tech-roles");
        AllowAnonymous();
        Options(x => x.WithTags("Catalog"));
        Summary(s =>
        {
            s.Summary = "Get tech roles catalog";
            s.Description = "Returns all tech roles and role categories from the database.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<TechRolesCatalogResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetCatalogTechRolesQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
