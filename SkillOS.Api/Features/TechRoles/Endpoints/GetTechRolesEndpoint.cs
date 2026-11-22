using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.TechRoles.DTOs;
using SkillOS.Api.Features.TechRoles.Queries.GetTechRoles;

namespace SkillOS.Api.Features.TechRoles.Endpoints;

public class GetTechRolesEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<TechRolesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetTechRolesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/");
        Group<TechRolesGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Get tech roles";
            s.Description = "Returns all tech roles and role categories from the database.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<TechRolesResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetTechRolesQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
