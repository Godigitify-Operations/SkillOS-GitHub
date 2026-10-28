using System;
using System.Collections.Generic;
using SkillOS.Api.Features.Users.Commands.Login.RefreshToken;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Utilities;
using SkillOS.Services.Errors;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Extensions.Localization;

namespace SkillOS.Api.Features.Users.Endpoints;

// Deliberately no [SkillOSAccess] — the refresh token itself is the credential here,
// and the caller's access token has usually already expired.
// Inherits from EndpointWithoutRequest so callers without a request body (e.g. browser cookie requests)
// are never rejected with 415 UnsupportedMediaType before ExecuteAsync runs.
public class RefreshTokenEndpoint : EndpointWithoutRequest<Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;
    private readonly IStringLocalizer _localizer;

    public RefreshTokenEndpoint(IMediator mediator, IStringLocalizer localizer)
    {
        _mediator = mediator;
        _localizer = localizer;
    }

    public override void Configure()
    {
        Post("/api/auth/refresh", "/api/auth/refresh-token", "/api/users/refresh-token");
        Options(x => x.WithTags("Auth", "Users"));
        Summary(s =>
        {
            s.Summary = "Refresh JWT access token";
            s.Description = "Exchanges a valid refresh token (via HttpOnly cookie or optional request body) for a new access token and rotated refresh token.";
            s.ExampleRequest = new RefreshTokenRequest { RefreshToken = "your_raw_refresh_token_string" };
        });
    }

    public override async Task<Results<Ok<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        string? rawToken = null;

        // 1. Resolve token from request body if a JSON payload was sent
        if (HttpContext.Request.HasJsonContentType())
        {
            try
            {
                var body = await HttpContext.Request.ReadFromJsonAsync<RefreshTokenRequest>(cancellationToken: ct);
                rawToken = body?.RefreshToken;
            }
            catch (System.Text.Json.JsonException)
            {
                // Fall back to cookie if body was empty or invalid JSON
            }
        }

        // 2. If not in body, resolve from secure HttpOnly cookie
        if (string.IsNullOrWhiteSpace(rawToken))
        {
            HttpContext.Request.Cookies.TryGetValue(AuthCookieHelper.RefreshTokenCookieName, out rawToken);
        }

        // 3. If missing from both body and cookie, reject with 401 Unauthorized
        if (string.IsNullOrWhiteSpace(rawToken))
        {
            AuthCookieHelper.ClearRefreshTokenCookie(HttpContext);
            ErrorOr.ErrorOr<LoginResponse> unauthorized = ErrorOr.Error.Unauthorized(
                ErrorCodes.User.InvalidRefreshToken,
                _localizer[ErrorCodes.User.InvalidRefreshToken]);
            return ResponseHandler.ProcessErrorOrOk(unauthorized);
        }

        // 4. Validate and rotate through MediatR CQRS handler
        var result = await _mediator.Send(new RefreshTokenCommand { RefreshToken = rawToken }, ct);

        // 5. Risk 2 & 3 mitigation: Rotate HttpOnly cookie on success, or wipe cookie on failure
        if (!result.IsError && !string.IsNullOrWhiteSpace(result.Value.RefreshToken))
        {
            AuthCookieHelper.AppendRefreshTokenCookie(HttpContext, result.Value.RefreshToken, result.Value.RefreshTokenExpiresAt);
        }
        else if (result.IsError)
        {
            AuthCookieHelper.ClearRefreshTokenCookie(HttpContext);
        }

        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
