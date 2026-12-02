using FastEndpoints;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Registration.Commands.SendVerificationCode;
using SkillOS.Api.Features.Registration.DTOs;

namespace SkillOS.Api.Features.Registration.Endpoints;

/// <summary>
/// Anonymous by design — there is no account yet. Separate from POST /api/users, which is an admin
/// tool and must not lose its guard.
/// </summary>
public class SendVerificationCodeEndpoint : Endpoint<
    SendVerificationCodeCommand,
    Results<Ok<ApiResponse<SendVerificationCodeResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("verification/send");
        Group<RegistrationGroup>();
        Summary(s =>
        {
            s.Summary = "Send a verification code";
            s.Description =
                "Sends a one-time code to an email address or mobile number so it can be proven at registration. " +
                "Rate limited per destination. Answers with conflict if already registered, or not found if resetting an unknown account.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<SendVerificationCodeResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        SendVerificationCodeCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result, "Verification code sent");
    }
}
