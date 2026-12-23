using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminLearners.Commands.RemoveAdminLearner;
using SkillOS.Api.Features.AdminLearners.Commands.ResendAdminLearnerInvite;
using SkillOS.Api.Features.AdminLearners.Commands.RevokeAdminLearnerInvite;
using SkillOS.Api.Features.AdminLearners.Commands.UpdateAdminLearnerRollNumber;
using SkillOS.Api.Features.InstituteStudents.Commands.MoveStudentBatch;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteStudents.Endpoints;

public sealed record UpdateInstituteStudentRollNumberRequest
{
    public Guid Id { get; init; }
    public string? RollNumber { get; init; }
}

public sealed record InstituteStudentIdRouteRequest
{
    public Guid Id { get; init; }
}

public sealed record MoveInstituteStudentBatchRequest
{
    public Guid Id { get; init; }
    public Guid TargetCohortId { get; init; }
}

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Edit)]
public sealed class UpdateInstituteStudentRollNumberEndpoint(IMediator mediator)
    : Endpoint<UpdateInstituteStudentRollNumberRequest, Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Patch("{id:guid}/roll-number");
        Group<InstituteStudentsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateInstituteStudentRollNumberRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new UpdateAdminLearnerRollNumberCommand { Id = req.Id, RollNumber = req.RollNumber }, ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Edit)]
public sealed class ResendInstituteStudentInviteEndpoint(IMediator mediator)
    : Endpoint<InstituteStudentIdRouteRequest, Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{id:guid}/resend-invite");
        Group<InstituteStudentsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        InstituteStudentIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new ResendAdminLearnerInviteCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Edit)]
public sealed class RevokeInstituteStudentInviteEndpoint(IMediator mediator)
    : Endpoint<InstituteStudentIdRouteRequest, Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{id:guid}/revoke");
        Group<InstituteStudentsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        InstituteStudentIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new RevokeAdminLearnerInviteCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Delete)]
public sealed class RemoveInstituteStudentEndpoint(IMediator mediator)
    : Endpoint<InstituteStudentIdRouteRequest, Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Delete("{id:guid}");
        Group<InstituteStudentsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        InstituteStudentIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new RemoveAdminLearnerCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Edit)]
public sealed class MoveInstituteStudentBatchEndpoint(IMediator mediator)
    : Endpoint<MoveInstituteStudentBatchRequest, Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{id:guid}/move-batch");
        Group<InstituteStudentsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        MoveInstituteStudentBatchRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new MoveInstituteStudentBatchCommand(req.Id, req.TargetCohortId), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}
