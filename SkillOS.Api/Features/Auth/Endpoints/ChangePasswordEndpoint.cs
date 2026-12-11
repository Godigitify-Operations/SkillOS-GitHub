using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Auth.Commands.ChangePassword;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Auth.Endpoints;

[SkillOSAuthenticated]
public sealed class ChangePasswordEndpoint : Endpoint<
    ChangePasswordCommand,
    Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public ChangePasswordEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("change-password");
        Group<AuthGroup>();
        Summary(s =>
        {
            s.Summary = "Change current user password";
            s.Description = "Verifies current password and updates the password for the signed-in user.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        ChangePasswordCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
