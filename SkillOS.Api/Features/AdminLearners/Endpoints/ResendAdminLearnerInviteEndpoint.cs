using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminLearners.Commands.ResendAdminLearnerInvite;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminLearners.Endpoints;

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Edit)]
public sealed class ResendAdminLearnerInviteEndpoint(IMediator mediator)
    : Endpoint<
        AdminLearnerIdRouteRequest,
        Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{id:guid}/resend-invite");
        Group<AdminLearnersGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        AdminLearnerIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new ResendAdminLearnerInviteCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict<object>(result);
    }
}
