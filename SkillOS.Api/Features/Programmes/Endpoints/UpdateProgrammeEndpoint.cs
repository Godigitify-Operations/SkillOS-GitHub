using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Programmes.Commands.UpdateProgramme;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Programmes.Endpoints;

[SkillOSAccess(MenuTypes.InstituteProgrammes, PermissionType.Edit)]
public class UpdateProgrammeEndpoint : Endpoint<
    UpdateProgrammeCommand,
    Results<Ok<ApiResponse<ProgrammeTableRowDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateProgrammeEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("{id:int}");
        Group<ProgrammesGroup>();
        Summary(s =>
        {
            s.Summary = "Update an existing programme";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ProgrammeTableRowDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateProgrammeCommand req,
        CancellationToken ct)
    {
        req.Id = Route<int>("id");
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
