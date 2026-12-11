using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Auth.Commands.UploadMyProfileImage;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Auth.Endpoints;

[SkillOSAuthenticated]
public sealed class UploadMyProfileImageEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private const long MultipartHeadroomBytes = 64 * 1024;
    private readonly IMediator _mediator;

    public UploadMyProfileImageEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("me/profile-image");
        Group<AuthGroup>();
        AllowFileUploads(dontAutoBindFormData: true);
        Options(b => b.WithMetadata(new RequestSizeLimitAttribute(ProfileImageHelper.MaxFileSizeBytes + MultipartHeadroomBytes)));
        Summary(s =>
        {
            s.Summary = "Upload profile photo";
            s.Description = "Uploads a JPG, PNG, or WebP profile photo (up to 5 MB) to blob storage for the signed-in user.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var file = Files.Count > 0 ? Files[0] : null;
        var result = await _mediator.Send(new UploadMyProfileImageCommand(file), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
