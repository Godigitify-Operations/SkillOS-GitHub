using System;
using SkillOS.Api.Attributes;
using SkillOS.Domain.Enum;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Features.Users.Queries;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace SkillOS.Api.Features.Users.Endpoints;

// Identity-scoped: any authenticated user may read their OWN profile. The handler resolves the user
// from UserContext and the query carries no id, which is exactly the contract SkillOSAuthenticated
// documents — and there is no parameter for a caller to tamper with.
//
// This was [SkillOSAccess(ManageUsers, View)], which only ever worked because the one seeded role
// held every administration permission. Self-registered learners hold none, so they got a 403
// reading their own profile; and the fix cannot be to grant them ManageUsers/View, because the same
// permission guards GetAllUsersEndpoint — every learner would be able to list every user.
[SkillOSAuthenticated]
public class GetUserProfileEndpoint : EndpointWithoutRequest<Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("/api/users/profile");
        Options(x => x.WithTags("Users"));
        Summary(s =>
        {
            s.Summary = "Get the signed-in user's profile";
            s.Description = "Returns the profile of the currently authenticated user";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(new GetUserProfileQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
