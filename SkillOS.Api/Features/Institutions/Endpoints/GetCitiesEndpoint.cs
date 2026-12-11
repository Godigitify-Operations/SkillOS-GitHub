using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Institutions.DTOs;
using SkillOS.Api.Features.Institutions.Queries.GetCities;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Institutions.Endpoints;

public sealed class GetCitiesEndpoint : Endpoint<
    GetCitiesQuery,
    Results<Ok<ApiResponse<CitiesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCitiesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("cities");
        Group<InstitutionsGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Search cities";
            s.Description = "Returns distinct active cities from institutions and universities in the database.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CitiesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetCitiesQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
