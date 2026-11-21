using System;
using SkillOS.Api.Attributes;
using SkillOS.Domain.Enum;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Auth.Queries.GetMe;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Auth.Endpoints;

// Any signed-in user, reading their own profile (no id in the request). Not ManageUsers/View:
// that permission also guards listing every user.
[SkillOSAuthenticated]
public class GetMeEndpoint : EndpointWithoutRequest<Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetMeEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("me");
        Group<AuthGroup>();
        Summary(s =>
        {
            s.Summary = "Get current authenticated user profile";
            s.Description = "Returns the profile and claims of the currently authenticated user";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        var result = await _mediator.Send(new GetMeQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
