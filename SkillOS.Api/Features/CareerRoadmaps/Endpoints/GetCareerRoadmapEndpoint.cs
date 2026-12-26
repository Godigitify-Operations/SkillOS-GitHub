using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.CareerRoadmaps.DTOs;
using SkillOS.Api.Features.CareerRoadmaps.Queries.GetCareerRoadmap;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.CareerRoadmaps.Endpoints;

public class GetCareerRoadmapRequest
{
    [QueryParam]
    public string? Role { get; set; }
}

public class GetCareerRoadmapEndpoint : Endpoint<
    GetCareerRoadmapRequest,
    Results<Ok<ApiResponse<CareerRoadmapDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCareerRoadmapEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/");
        Group<CareerRoadmapsGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Get career roadmap by role";
            s.Description = "Returns the ordered learning roadmap stages for the given tech role, falling back to the default roadmap.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CareerRoadmapDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetCareerRoadmapRequest req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetCareerRoadmapQuery(req.Role), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
