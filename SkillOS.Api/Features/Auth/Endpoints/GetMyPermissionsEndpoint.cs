using System;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Queries.GetMyPermissions;

namespace SkillOS.Api.Features.Auth.Endpoints;

// Identity-scoped: every signed-in user must be able to ask "what may I do?", including users with
// no permissions at all — a client needs that answer to render navigation and guard routes. So this
// requires authentication but no menu permission. The handler resolves the caller from UserContext
// and accepts no Id, so it cannot leak another user's permissions.
[SkillOSAuthenticated]
public class GetMyPermissionsEndpoint : EndpointWithoutRequest<Results<Ok<ApiResponse<MyPermissionsResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("/api/users/me/permissions");
        Options(x => x.WithTags("Users"));
        Summary(s =>
        {
            s.Summary = "Get the signed-in user's effective permissions";
            s.Description = "Returns every menu the caller holds at least one permission on, grouped "
                          + "by module, with the effective permissions on each after role grants and "
                          + "user-level overrides are resolved (an explicit Denied always wins). Each "
                          + "menu carries its route, icon, display order and navigation section, so "
                          + "this single response is both the permission set and the client's "
                          + "navigation. Menus the caller cannot access are omitted.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<MyPermissionsResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(new GetMyPermissionsQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
