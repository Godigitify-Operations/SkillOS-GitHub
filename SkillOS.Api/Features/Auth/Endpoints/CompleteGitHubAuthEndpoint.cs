using FastEndpoints;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Auth.Commands.CompleteGitHubAuth;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Endpoints;

public class CompleteGitHubAuthEndpoint : Endpoint<
    CompleteGitHubAuthCommand,
    Results<Ok<ApiResponse<GitHubAuthResultResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("github/callback");
        Group<AuthGroup>();
        Summary(s =>
        {
            s.Summary = "Complete a GitHub sign-in or sign-up";
            s.Description =
                "Exchanges the authorization code GitHub returned. Answers either a session (the address "
                + "already has an account and the flow began on the sign-in screen) or a registration draft "
                + "carrying the verified email, the name, and the proof-of-address token that "
                + "POST /api/auth/register accepts. A 409 USER_002 means the address already has an account "
                + "and the flow began on the register screen.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<GitHubAuthResultResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CompleteGitHubAuthCommand req, CancellationToken ct)
    {
        var result = await Resolve<IMediator>().Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
