using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Commands.ResendInstituteAdminInvitation;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminInstitutes.Endpoints;

[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.Edit)]
public sealed class ResendInstituteAdminInvitationEndpoint : Endpoint<
    ResendInstituteAdminInvitationCommand,
    Results<Ok<ApiResponse<InstituteAdminInviteResultDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public ResendInstituteAdminInvitationEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{id:guid}/invitations/{invitationId:guid}/resend");
        Group<AdminInstitutesGroup>();
        Summary(s =>
        {
            s.Summary = "Resend an institute admin invitation";
            s.Description = "Issues a fresh token and expiry; the previous link stops working.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstituteAdminInviteResultDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        ResendInstituteAdminInvitationCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
