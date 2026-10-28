using System;
using SkillOS.Api.Features.Users.Commands.Login;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.RateLimiting;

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
        Options(x =>
        {
            x.WithTags("Auth", "Users");
            x.RequireRateLimiting("auth-login");
        });
        Summary(s =>
        {
            s.Summary = "Sign in user";
            s.Description = "Authenticates a user with email or username and password, returning JWT access and refresh tokens.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(LoginCommand req, CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
