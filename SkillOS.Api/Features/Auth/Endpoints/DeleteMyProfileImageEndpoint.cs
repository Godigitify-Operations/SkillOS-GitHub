using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Auth.Commands.DeleteMyProfileImage;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Auth.Endpoints;

[SkillOSAuthenticated]
public sealed class DeleteMyProfileImageEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public DeleteMyProfileImageEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Delete("me/profile-image");
        Group<AuthGroup>();
        Summary(s =>
        {
            s.Summary = "Remove profile photo";
            s.Description = "Deletes the signed-in user's profile photo from blob storage and clears it from their profile.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new DeleteMyProfileImageCommand(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
