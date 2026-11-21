using FastEndpoints;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Registration.Commands.SendVerificationCode;
using SkillOS.Api.Features.Registration.DTOs;

namespace SkillOS.Api.Features.Registration.Endpoints;

/// <summary>
/// Deliberately no <c>[SkillOSAccess]</c> — registration happens before there is an account, so
/// every endpoint in this feature is anonymous by design rather than by omission. That is exactly
/// why they are here and not in Features/Users: <c>POST /api/users</c> is an administrator's tool,
/// and the version of it that anyone on the internet may call has to be a different endpoint with
/// different rules, not the same one with its guard taken off.
/// </summary>
public class SendVerificationCodeEndpoint : Endpoint<
    SendVerificationCodeCommand,
    Results<Ok<ApiResponse<SendVerificationCodeResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("/api/auth/verification/send");
        Options(x => x.WithTags("Registration"));
        Summary(s =>
        {
            s.Summary = "Send a verification code";
            s.Description =
                "Sends a one-time code to an email address or mobile number so it can be proven at registration. " +
                "Rate limited per destination. Answers the same way whether or not an account already uses the address.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<SendVerificationCodeResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        SendVerificationCodeCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Verification code sent");
    }
}
