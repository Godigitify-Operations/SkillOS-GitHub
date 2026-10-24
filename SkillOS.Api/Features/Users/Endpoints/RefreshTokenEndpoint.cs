using System;
using SkillOS.Api.Features.Users.Commands.Login.RefreshToken;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace SkillOS.Api.Features.Users.Endpoints;

// Deliberately no [SkillOSAccess] — the refresh token itself is the credential here,
// and the caller's access token has usually already expired.
public class RefreshTokenEndpoint : Endpoint<RefreshTokenCommand, Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("/api/users/refresh-token");
        Options(x => x.WithTags("Users"));
        Summary(s =>
        {
            s.Summary = "Refresh a token";
            s.Description = "Refreshes a token with the provided refresh token";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(RefreshTokenCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
