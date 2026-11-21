using FastEndpoints;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Registration.Commands.VerifyCode;
using SkillOS.Api.Features.Registration.DTOs;

namespace SkillOS.Api.Features.Registration.Endpoints;

// Anonymous by design. USER_002 needs ProcessErrorOrOkWithConflict; the plain variant would answer 400.
public class VerifyCodeEndpoint : Endpoint<
    VerifyCodeCommand,
    Results<Ok<ApiResponse<VerifyCodeResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("verification/verify");
        Group<RegistrationGroup>();
        Summary(s =>
        {
            s.Summary = "Verify a code";
            s.Description =
                "Checks a one-time code and returns a short-lived token proving that address. " +
                "The token is what POST /api/auth/register accepts as proof. " +
                "Answers 409 USER_002 when the address is already registered — the caller has proven " +
                "they hold it by this point, so saying so here is not account enumeration.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<VerifyCodeResponse>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        VerifyCodeCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result, "Verified");
    }
}
