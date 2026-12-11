using System.Net;
using FastEndpoints;
using Mapster;
using Microsoft.AspNetCore.Http.HttpResults;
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
public sealed class DeleteMyProfileImageEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<UserResponse>>, NotFound<ApiErrorResponse>, UnauthorizedHttpResult>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly string _privateContainer;

    public DeleteMyProfileImageEndpoint(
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
        Delete("me/profile-image");
        Group<AuthGroup>();
        Summary(s =>
        {
            s.Summary = "Remove profile photo";
            s.Description = "Deletes the signed-in user's profile photo from blob storage and clears it from their profile.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UserResponse>>, NotFound<ApiErrorResponse>, UnauthorizedHttpResult>> ExecuteAsync(
        CancellationToken ct)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return TypedResults.Unauthorized();
        }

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
        if (!string.IsNullOrWhiteSpace(oldBlobKey))
        {
            user.ProfileImageBlobKey = null;
            user.UpdatedAt = DateTime.UtcNow;
            user.UpdatedBy = userId;
            _userRepository.Update(user);
            await _userRepository.SaveChangesAsync(ct);

            if (_blobStorage.IsConfigured)
            {
                await _blobStorage.DeleteAsync(_privateContainer, oldBlobKey, ct);
            }
        }

        var response = await _userRepository.Get()
            .Where(u => u.Id == userId)
            .ProjectToType<UserResponse>()
            .FirstAsync(ct);

        ProfileImageHelper.ResolveUrl(response, _blobStorage, _privateContainer);

        return TypedResults.Ok(new ApiResponse<UserResponse>(
            HttpStatusCode.OK,
            "Profile photo removed successfully",
            response));
    }
}
