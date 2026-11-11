using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Catalog.DTOs;
using SkillOS.Api.Features.Catalog.Queries;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Catalog.Endpoints;

public class GetCatalogInstitutionsRequest
{
    public string? Q { get; set; }
    public int Limit { get; set; } = 30;
}

public class GetCatalogInstitutionsEndpoint : Endpoint<
    GetCatalogInstitutionsRequest,
    Results<Ok<ApiResponse<InstitutionsCatalogResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCatalogInstitutionsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/catalog/institutions", "/api/learners/onboarding/institutions");
        AllowAnonymous();
        Options(x => x.WithTags("Catalog"));
        Summary(s =>
        {
            s.Summary = "Search and retrieve institutions catalog";
            s.Description = "Returns institutions matching search query from the backend database.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstitutionsCatalogResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetCatalogInstitutionsRequest req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetCatalogInstitutionsQuery(req.Q, req.Limit), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
