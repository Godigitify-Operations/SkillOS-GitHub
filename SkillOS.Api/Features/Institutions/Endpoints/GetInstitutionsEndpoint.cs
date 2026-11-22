using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.Institutions.DTOs;
using SkillOS.Api.Features.Institutions.Queries.GetInstitutions;

namespace SkillOS.Api.Features.Institutions.Endpoints;

public class GetInstitutionsEndpoint : Endpoint<
    GetInstitutionsQuery,
    Results<Ok<ApiResponse<InstitutionsResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetInstitutionsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/");
        Group<InstitutionsGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Search institutions";
            s.Description = "Returns institutions matching search query from the backend database.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstitutionsResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetInstitutionsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
