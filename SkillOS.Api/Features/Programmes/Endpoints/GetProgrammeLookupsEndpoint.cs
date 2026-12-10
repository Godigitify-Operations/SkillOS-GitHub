using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Features.Programmes.Queries.GetProgrammeLookups;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Programmes.Endpoints;

[SkillOSAccess(MenuTypes.InstituteProgrammes, PermissionType.View)]
public class GetProgrammeLookupsEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<ProgrammeLookupsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetProgrammeLookupsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("lookups");
        Group<ProgrammesGroup>();
        Summary(s =>
        {
            s.Summary = "Get lookups for programme filters and form";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ProgrammeLookupsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetProgrammeLookupsQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
