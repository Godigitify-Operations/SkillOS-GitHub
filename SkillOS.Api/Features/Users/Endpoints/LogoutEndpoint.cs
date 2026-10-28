using System;
using System.Threading;
using System.Threading.Tasks;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Users.Commands.Logout;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

using SkillOS.Api.Utilities;

namespace SkillOS.Api.Features.Users.Endpoints;

[SkillOSAuthenticated]
public class LogoutEndpoint : EndpointWithoutRequest<Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public LogoutEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("/api/auth/logout", "/api/users/logout");
        Options(x => x.WithTags("Auth", "Users"));
        Summary(s =>
        {
            s.Summary = "Sign out user";
            s.Description = "Revokes the active refresh token and signs out the current authenticated user.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        var result = await _mediator.Send(new LogoutCommand(), ct);

        // Always purge the client-side HttpOnly cookie regardless of server revocation status
        AuthCookieHelper.ClearRefreshTokenCookie(HttpContext);

        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
