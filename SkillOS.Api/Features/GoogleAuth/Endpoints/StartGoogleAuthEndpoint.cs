using FastEndpoints;
using SkillOS.Api.Features.GoogleAuth.Commands.StartGoogleAuth;
using SkillOS.Api.Features.GoogleAuth.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace SkillOS.Api.Features.GoogleAuth.Endpoints;

/// <summary>
/// Anonymous by design, like the rest of the registration surface — the whole point is that nobody
/// has a session yet. It creates nothing and reveals nothing: the answer is the same URL shape for
/// every caller, and says nothing about whether any address has an account.
/// </summary>
public class StartGoogleAuthEndpoint : Endpoint<
    StartGoogleAuthCommand,
    Results<Ok<ApiResponse<GoogleAuthUrlResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("/api/auth/google/url");
        Options(x => x.WithTags("Google sign-in"));
        Summary(s =>
        {
            s.Summary = "Begin a Google sign-in or sign-up";
            s.Description =
                "Returns the Google authorization URL to send the browser to, plus the signed state it carries. "
                + "The caller must remember the state and refuse any callback that does not present the same one. "
                + "Answers EXT_001 when Authentication:Google is not configured.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<GoogleAuthUrlResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        StartGoogleAuthCommand req, CancellationToken ct)
    {
        var result = await Resolve<IMediator>().Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
