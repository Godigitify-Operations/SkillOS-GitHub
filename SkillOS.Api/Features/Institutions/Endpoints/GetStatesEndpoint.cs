using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Institutions.DTOs;
using SkillOS.Api.Features.Institutions.Queries.GetStates;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Institutions.Endpoints;

public sealed class GetStatesEndpoint : Endpoint<
    GetStatesQuery,
    Results<Ok<ApiResponse<StatesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetStatesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("states");
        Group<InstitutionsGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Search states";
            s.Description = "Returns distinct active states from institutions in the database.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<StatesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetStatesQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
