using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Programmes.Commands.CreateProgramme;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Programmes.Endpoints;

[SkillOSAccess(MenuTypes.InstituteProgrammes, PermissionType.Add)]
public class CreateProgrammeEndpoint : Endpoint<
    CreateProgrammeCommand,
    Results<Ok<ApiResponse<ProgrammeTableRowDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateProgrammeEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("");
        Group<ProgrammesGroup>();
        Summary(s =>
        {
            s.Summary = "Create a new programme";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ProgrammeTableRowDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateProgrammeCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
