using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Auth.Commands.UpdateMyNotificationPreferences;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Auth.Endpoints;

[SkillOSAuthenticated]
public sealed class UpdateMyNotificationPreferencesEndpoint : Endpoint<
    UpdateMyNotificationPreferencesCommand,
    Results<Ok<ApiResponse<NotificationPreferencesResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateMyNotificationPreferencesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("me/notifications");
        Group<AuthGroup>();
        Summary(s =>
        {
            s.Summary = "Update current user's notification preferences";
            s.Description = "Saves per-category in-app and email notification settings for the signed-in user.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<NotificationPreferencesResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateMyNotificationPreferencesCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
