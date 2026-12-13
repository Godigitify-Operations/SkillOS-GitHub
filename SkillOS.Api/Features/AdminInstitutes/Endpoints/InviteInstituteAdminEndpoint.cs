using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Commands.InviteInstituteAdmin;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminInstitutes.Endpoints;

[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.Add)]
public sealed class InviteInstituteAdminEndpoint : Endpoint<
    InviteInstituteAdminCommand,
    Results<Ok<ApiResponse<InstituteAdminInviteResultDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public InviteInstituteAdminEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{id:guid}/invitations");
        Group<AdminInstitutesGroup>();
        Summary(s =>
        {
            s.Summary = "Invite an institute admin";
            s.Description = "Sends a single-use activation link that expires after 7, 14 or 30 days. Inviting an address with a pending invitation refreshes that invitation.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstituteAdminInviteResultDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        InviteInstituteAdminCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
