using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Programmes.Commands.DeleteProgramme;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Programmes.Endpoints;

[SkillOSAccess(MenuTypes.InstituteProgrammes, PermissionType.Delete)]
public class DeleteProgrammeEndpoint : EndpointWithoutRequest<
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public DeleteProgrammeEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Delete("{id:int}");
        Group<ProgrammesGroup>();
        Summary(s =>
        {
            s.Summary = "Delete a programme";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var id = Route<int>("id");
        var result = await _mediator.Send(new DeleteProgrammeCommand { Id = id }, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
