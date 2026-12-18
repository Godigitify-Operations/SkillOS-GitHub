using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminLearners.Commands.ManageAdminLearner;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminLearners.Endpoints;

public sealed record UpdateAdminLearnerRollNumberRequest
{
    public Guid Id { get; init; }
    public string? RollNumber { get; init; }
}

public sealed record AdminLearnerIdRouteRequest
{
    public Guid Id { get; init; }
}

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Edit)]
public sealed class UpdateAdminLearnerRollNumberEndpoint(IMediator mediator)
    : Endpoint<UpdateAdminLearnerRollNumberRequest, Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Patch("{id:guid}/roll-number");
        Group<AdminLearnersGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateAdminLearnerRollNumberRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new UpdateAdminLearnerRollNumberCommand(req.Id, req.RollNumber), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Edit)]
public sealed class ResendAdminLearnerInviteEndpoint(IMediator mediator)
    : Endpoint<AdminLearnerIdRouteRequest, Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{id:guid}/resend-invite");
        Group<AdminLearnersGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        AdminLearnerIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new ResendAdminLearnerInviteCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Edit)]
public sealed class RevokeAdminLearnerInviteEndpoint(IMediator mediator)
    : Endpoint<AdminLearnerIdRouteRequest, Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{id:guid}/revoke");
        Group<AdminLearnersGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        AdminLearnerIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new RevokeAdminLearnerInviteCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Delete)]
public sealed class RemoveAdminLearnerEndpoint(IMediator mediator)
    : Endpoint<AdminLearnerIdRouteRequest, Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Delete("{id:guid}");
        Group<AdminLearnersGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        AdminLearnerIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new RemoveAdminLearnerCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}
