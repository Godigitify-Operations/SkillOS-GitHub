using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Features.Programmes.Queries.GetProgrammeById;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Programmes.Endpoints;

[SkillOSAccess(MenuTypes.InstituteProgrammes, PermissionType.View)]
public class GetProgrammeByIdEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<ProgrammeTableRowDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetProgrammeByIdEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("{id:int}");
        Group<ProgrammesGroup>();
        Summary(s =>
        {
            s.Summary = "Get programme by id";
            s.Description = "Returns a single programme scoped to the institute (or any university for SuperAdmin).";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ProgrammeTableRowDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var id = Route<int>("id");
        var result = await _mediator.Send(new GetProgrammeByIdQuery(id), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
