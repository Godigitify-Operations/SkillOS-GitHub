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
    private readonly IMediator _mediator;

    public RefreshTokenEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("/api/auth/refresh", "/api/auth/refresh-token", "/api/users/refresh-token");
        Options(x => x.WithTags("Auth", "Users"));
        Summary(s =>
        {
            s.Summary = "Refresh JWT access token";
            s.Description = "Exchanges a valid refresh token for a new access token and rotated refresh token.";
            s.ExampleRequest = new RefreshTokenCommand { RefreshToken = "your_raw_refresh_token_string" };
        });
    }

    public override async Task<Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(RefreshTokenCommand req, CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
