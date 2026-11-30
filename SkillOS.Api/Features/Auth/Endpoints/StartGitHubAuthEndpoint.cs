using FastEndpoints;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Auth.Commands.StartGitHubAuth;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Endpoints;

public class StartGitHubAuthEndpoint : Endpoint<
    StartGitHubAuthCommand,
    Results<Ok<ApiResponse<GitHubAuthUrlResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("github/url");
        Group<AuthGroup>();
        Summary(s =>
        {
            s.Summary = "Begin a GitHub sign-in or sign-up";
            s.Description =
                "Returns the GitHub authorization URL to send the browser to, plus the signed state it carries. "
                + "The caller must remember the state and refuse any callback that does not present the same one. "
                + "Answers EXT_005 when Authentication:GitHub is not configured.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<GitHubAuthUrlResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        StartGitHubAuthCommand req, CancellationToken ct)
    {
        var result = await Resolve<IMediator>().Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
