using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminMentors.Commands;
using SkillOS.Api.Features.AdminMentors.DTOs;
using SkillOS.Api.Features.AdminMentors.Queries;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminMentors.Endpoints;

[SkillOSAccess(MenuTypes.ManageMentors, PermissionType.View)]
public sealed class GetAdminMentorsEndpoint(IMediator mediator) : Endpoint<
    GetAdminMentorsQuery,
    Results<Ok<ApiResponse<AdminMentorsResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("");
        Group<AdminMentorsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<AdminMentorsResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetAdminMentorsQuery req,
        CancellationToken ct)
    {
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}

[SkillOSAccess(MenuTypes.ManageMentors, PermissionType.Add)]
public sealed class InviteSkillOsMentorEndpoint(IMediator mediator) : Endpoint<
    InviteSkillOsMentorCommand,
    Results<Ok<ApiResponse<InviteSkillOsMentorResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("invite");
        Group<AdminMentorsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<InviteSkillOsMentorResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        InviteSkillOsMentorCommand req,
        CancellationToken ct)
    {
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}

public sealed record AdminMentorIdRouteRequest
{
    public Guid Id { get; init; }
}

[SkillOSAccess(MenuTypes.ManageMentors, PermissionType.Edit)]
public sealed class ResendAdminMentorInviteEndpoint(IMediator mediator) : Endpoint<
    AdminMentorIdRouteRequest,
    Results<Ok<ApiResponse<InviteSkillOsMentorResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{id:guid}/resend");
        Group<AdminMentorsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<InviteSkillOsMentorResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        AdminMentorIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new ResendAdminMentorInviteCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}

[SkillOSAccess(MenuTypes.ManageMentors, PermissionType.Delete)]
public sealed class RevokeAdminMentorEndpoint(IMediator mediator) : Endpoint<
    AdminMentorIdRouteRequest,
    Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Delete("{id:guid}");
        Group<AdminMentorsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<object>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        AdminMentorIdRouteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new RevokeAdminMentorCommand(req.Id), ct);
        return ResponseHandler.ProcessErrorOrOk<object>(result);
    }
}
