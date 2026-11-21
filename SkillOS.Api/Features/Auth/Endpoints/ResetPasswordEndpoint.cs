using System.Threading;
using System.Threading.Tasks;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.Auth.Commands.ResetPassword;

namespace SkillOS.Api.Features.Auth.Endpoints;

/// <summary>
/// Unauthenticated endpoint allowing a user to reset their password using proof of email ownership.
/// </summary>
public class ResetPasswordEndpoint : Endpoint<
    ResetPasswordCommand,
    Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("/api/auth/password/reset", "/api/auth/reset-password");
        AllowAnonymous();
        Options(x => x.WithTags("Auth"));
        Summary(s =>
        {
            s.Summary = "Self-service password reset";
            s.Description = "Resets user password with valid email verification token or one-time code and revokes active sessions.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        ResetPasswordCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Password reset successfully");
    }
}
