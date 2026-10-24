using FastEndpoints;
using SkillOS.Api.Features.GoogleAuth.Commands.CompleteGoogleAuth;
using SkillOS.Api.Features.GoogleAuth.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace SkillOS.Api.Features.GoogleAuth.Endpoints;

/// <summary>
/// Anonymous, and it is the one endpoint in this feature that can hand out a session — so read
/// <see cref="CompleteGoogleAuthCommandHandler"/> before changing it. Everything that makes it safe
/// to be anonymous is in there: the state must verify, the authorization code must survive an
/// exchange with Google using this application's client secret, and the address must come back
/// verified.
///
/// <c>ProcessErrorOrOkWithConflict</c> rather than the plain Ok variant, because 409 is a real
/// answer here: an address that already has an account, refused on the register branch.
/// </summary>
public class CompleteGoogleAuthEndpoint : Endpoint<
    CompleteGoogleAuthCommand,
    Results<Ok<ApiResponse<GoogleAuthResultResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("/api/auth/google/callback");
        Options(x => x.WithTags("Google sign-in"));
        Summary(s =>
        {
            s.Summary = "Complete a Google sign-in or sign-up";
            s.Description =
                "Exchanges the authorization code Google returned. Answers either a session (the address "
                + "already has an account and the flow began on the sign-in screen) or a registration draft "
                + "carrying the verified email, the name, and the proof-of-address token that "
                + "POST /api/auth/register accepts. A 409 USER_002 means the address already has an account "
                + "and the flow began on the register screen.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<GoogleAuthResultResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CompleteGoogleAuthCommand req, CancellationToken ct)
    {
        var result = await Resolve<IMediator>().Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
