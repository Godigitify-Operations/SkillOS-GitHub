using System;
using SkillOS.Api.Features.Users.Commands.Login;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

using SkillOS.Api.Utilities;

namespace SkillOS.Api.Features.Users.Endpoints;

// Deliberately no [SkillOSAccess] — login must be reachable without a token.
public class LoginEndpoint : Endpoint<LoginCommand, Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public LoginEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("/api/auth/login", "/api/users/login");
        Options(x => x.WithTags("Auth", "Users"));
        Summary(s =>
        {
            s.Summary = "Sign in user";
            s.Description = "Authenticates a user with email or username and password, returning JWT access and refresh tokens.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(LoginCommand req, CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);

        // Attach secure HttpOnly cookie for web browser SPA clients
        if (!result.IsError && !string.IsNullOrWhiteSpace(result.Value.RefreshToken))
        {
            AuthCookieHelper.AppendRefreshTokenCookie(HttpContext, result.Value.RefreshToken, result.Value.RefreshTokenExpiresAt);
        }

        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
