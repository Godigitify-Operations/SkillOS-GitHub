using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Catalog.DTOs;
using SkillOS.Api.Features.Catalog.Queries;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Catalog.Endpoints;

public class GetCatalogCoursesRequest
{
    public string? Stage { get; set; }
}

public class GetCatalogCoursesEndpoint : Endpoint<
    GetCatalogCoursesRequest,
    Results<Ok<ApiResponse<CoursesCatalogResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCatalogCoursesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/catalog/courses", "/api/learners/onboarding/courses");
        AllowAnonymous();
        Options(x => x.WithTags("Catalog"));
        Summary(s =>
        {
            s.Summary = "Get courses catalog";
            s.Description = "Returns the courses list for a given education stage or all courses grouped by stage.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CoursesCatalogResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetCatalogCoursesRequest req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetCatalogCoursesQuery(req.Stage), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
