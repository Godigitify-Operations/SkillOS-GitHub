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

// Any signed-in user, even with no permissions — clients need it to build navigation.
[SkillOSAuthenticated]
public class GetMyPermissionsEndpoint : EndpointWithoutRequest<Results<Ok<ApiResponse<MyPermissionsResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("me/permissions");
        Group<AuthGroup>();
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
