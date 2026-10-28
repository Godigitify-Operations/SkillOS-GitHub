using FastEndpoints;
using SkillOS.Api.Features.Registration.Commands.RegisterLearner;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

using SkillOS.Api.Utilities;

namespace SkillOS.Api.Features.Registration.Endpoints;

// Anonymous — see SendVerificationCodeEndpoint for why every endpoint in this feature is.
public class RegisterLearnerEndpoint : Endpoint<
    RegisterLearnerCommand,
    Results<Created<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public RegisterLearnerEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("/api/auth/register");
        Options(x => x.WithTags("Auth", "Registration"));
        Summary(s =>
        {
            s.Summary = "Register a learner";
            s.Description =
                "Creates a learner account from a verified email address, assigns the Learner role, and signs the new user in. " +
                "Requires the verification token returned by POST /api/auth/verification/verify.";
        });
    }

    public override async Task<Results<Created<ApiResponse<LoginResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        RegisterLearnerCommand req, CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);

        // Attach secure HttpOnly cookie for web browser SPA clients
        if (!result.IsError && !string.IsNullOrWhiteSpace(result.Value.RefreshToken))
        {
            AuthCookieHelper.AppendRefreshTokenCookie(HttpContext, result.Value.RefreshToken, result.Value.RefreshTokenExpiresAt);
        }

        // Location points at the caller's own profile rather than at /api/users/{id}, which needs
        // the ManageUsers permission a learner will never hold — a 201 whose Location answers 403
        // is worse than no Location at all.
        return ResponseHandler.ProcessErrorOrCreated(result, "/api/users/profile", "Account created");
    }
}
