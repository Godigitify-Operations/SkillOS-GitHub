using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Features.Programmes.Queries.GetProgrammes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Programmes.Endpoints;

[SkillOSAccess(MenuTypes.InstituteProgrammes, PermissionType.View)]
public class GetProgrammesEndpoint : Endpoint<
    GetProgrammesQuery,
    Results<Ok<ApiResponse<PagedResult<ProgrammeTableRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetProgrammesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("");
        Group<ProgrammesGroup>();
        Summary(s =>
        {
            s.Summary = "Get programmes table";
            s.Description = "Returns paginated programmes scoped to the institute (or all universities for SuperAdmin).";
        });
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<ProgrammeTableRowDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetProgrammesQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
