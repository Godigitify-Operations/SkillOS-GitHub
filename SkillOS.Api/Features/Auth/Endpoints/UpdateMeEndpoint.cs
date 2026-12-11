using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Auth.Commands.UpdateMe;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Auth.Endpoints;

[SkillOSAuthenticated]
public sealed class UpdateMeEndpoint : Endpoint<
    UpdateMeCommand,
    Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateMeEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("me");
        Group<AuthGroup>();
        Summary(s =>
        {
            s.Summary = "Update current authenticated user profile";
            s.Description = "Updates basic profile details (first name, last name, phone, city) for the signed-in user.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateMeCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
