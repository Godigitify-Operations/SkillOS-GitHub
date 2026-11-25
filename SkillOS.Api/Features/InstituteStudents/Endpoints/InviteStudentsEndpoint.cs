using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteStudents.Commands.InviteStudents;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteStudents.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Add)]
public class InviteStudentsEndpoint : Endpoint<
    InviteStudentsCommand,
    Results<Ok<ApiResponse<List<StudentInvitationDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public InviteStudentsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("invite");
        Group<InstituteStudentsGroup>();
        Summary(s =>
        {
            s.Summary = "Onboard and invite students in bulk or manually";
            s.Description = "Creates student invitation tokens, enqueues invitation emails, and returns direct onboarding links.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<StudentInvitationDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        InviteStudentsCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
