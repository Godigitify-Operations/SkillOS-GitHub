using System.Threading;
using System.Threading.Tasks;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Users.Commands.SelfResetPassword;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Users.Endpoints;

/// <summary>
/// Unauthenticated endpoint allowing a user to reset their password using proof of email ownership.
/// </summary>
public class SelfResetPasswordEndpoint : Endpoint<
    SelfResetPasswordCommand,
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
        SelfResetPasswordCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Password reset successfully");
    }
}
