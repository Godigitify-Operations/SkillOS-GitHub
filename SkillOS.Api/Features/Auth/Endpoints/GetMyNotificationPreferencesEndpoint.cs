using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Queries.GetMyNotificationPreferences;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Auth.Endpoints;

[SkillOSAuthenticated]
public sealed class GetMyNotificationPreferencesEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<NotificationPreferencesResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetMyNotificationPreferencesEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("me/notifications");
        Group<AuthGroup>();
        Summary(s =>
        {
            s.Summary = "Get current user's notification preferences";
            s.Description = "Returns per-category in-app and email notification settings for the signed-in user.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<NotificationPreferencesResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetMyNotificationPreferencesQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
