using System.Net;
using FastEndpoints;
using Mapster;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Auth.Endpoints;

[SkillOSAuthenticated]
[RequestSizeLimit(ProfileImageHelper.MaxFileSizeBytes)]
public sealed class UploadMyProfileImageEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, UnauthorizedHttpResult>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly string _privateContainer;

    public UploadMyProfileImageEndpoint(
        IUserRepository userRepository,
        UserContext userContext,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _userRepository = userRepository;
        _userContext = userContext;
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _localizer = localizer;
    }

    public override void Configure()
    {
        Post("me/profile-image");
        Group<AuthGroup>();
        AllowFileUploads(dontAutoBindFormData: true);
        Summary(s =>
        {
            s.Summary = "Upload profile photo";
            s.Description = "Uploads a JPG, PNG, or WebP profile photo (up to 5 MB) to blob storage for the signed-in user.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UserResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, UnauthorizedHttpResult>> ExecuteAsync(
        CancellationToken ct)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return TypedResults.Unauthorized();
        }

        if (!_blobStorage.IsConfigured)
        {
            var msg = _localizer[ErrorCodes.Storage.NotConfigured].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Storage.NotConfigured, msg)]));
        }

        if (Files.Count == 0)
        {
            return TypedResults.BadRequest(new ApiErrorResponse(
                HttpStatusCode.BadRequest,
                "Please select an image file to upload.",
                [new SkillOSError(ErrorCodes.Validation.Required, "file", "Please select an image file to upload.")]));
        }

        var file = Files[0];
        if (file.Length <= 0)
        {
            return TypedResults.BadRequest(new ApiErrorResponse(
                HttpStatusCode.BadRequest,
                "The selected file is empty.",
                [new SkillOSError(ErrorCodes.Validation.InvalidFormat, "file", "The selected file is empty.")]));
        }

        if (file.Length > ProfileImageHelper.MaxFileSizeBytes)
        {
            return TypedResults.BadRequest(new ApiErrorResponse(
                HttpStatusCode.BadRequest,
                "Profile photo must be 5 MB or smaller.",
                [new SkillOSError(ErrorCodes.Validation.MaxLength, "file", "Profile photo must be 5 MB or smaller.")]));
        }

        await using var stream = file.OpenReadStream();
        var header = new byte[12];
        var read = await stream.ReadAsync(header.AsMemory(0, header.Length), ct);
        if (!ProfileImageHelper.TryValidateImage(file.FileName, header.AsSpan(0, read), out var contentType, out var extension))
        {
            return TypedResults.BadRequest(new ApiErrorResponse(
                HttpStatusCode.BadRequest,
                "Please upload a valid JPG, PNG, or WebP image.",
                [new SkillOSError(ErrorCodes.Validation.InvalidFormat, "file", "Please upload a valid JPG, PNG, or WebP image.")]));
        }

        stream.Position = 0;

        var user = await _userRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, ct);

        if (user is null)
        {
            var notFoundMsg = _localizer[ErrorCodes.User.NotFound, userId].Value;
            return TypedResults.NotFound(new ApiErrorResponse(
                HttpStatusCode.NotFound,
                notFoundMsg,
                [new SkillOSError(ErrorCodes.User.NotFound, notFoundMsg)]));
        }

        var oldBlobKey = user.ProfileImageBlobKey;
        var newBlobKey = ProfileImageHelper.BuildBlobKey(userId, extension);

        await _blobStorage.UploadAsync(_privateContainer, newBlobKey, stream, contentType, ct);

        user.ProfileImageBlobKey = newBlobKey;
        user.UpdatedAt = DateTime.UtcNow;
        user.UpdatedBy = userId;
        _userRepository.Update(user);
        await _userRepository.SaveChangesAsync(ct);

        if (!string.IsNullOrWhiteSpace(oldBlobKey) && oldBlobKey != newBlobKey)
        {
            await _blobStorage.DeleteAsync(_privateContainer, oldBlobKey, ct);
        }

        var response = await _userRepository.Get()
            .Where(u => u.Id == userId)
            .ProjectToType<UserResponse>()
            .FirstAsync(ct);

        ProfileImageHelper.ResolveUrl(response, _blobStorage, _privateContainer);

        return TypedResults.Ok(new ApiResponse<UserResponse>(
            HttpStatusCode.OK,
            "Profile photo updated successfully",
            response));
    }
}
