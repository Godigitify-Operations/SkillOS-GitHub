using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Auth.Commands.UploadMyProfileImage;

public sealed class UploadMyProfileImageHandler
    : IRequestHandler<UploadMyProfileImageCommand, ErrorOr<UserResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<UploadMyProfileImageHandler> _logger;
    private readonly string _privateContainer;

    public UploadMyProfileImageHandler(
        IUserRepository userRepository,
        UserContext userContext,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer,
        ILogger<UploadMyProfileImageHandler> logger)
    {
        _userRepository = userRepository;
        _userContext = userContext;
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<UserResponse>> Handle(
        UploadMyProfileImageCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        if (!_blobStorage.IsConfigured)
        {
            return Error.Validation(ErrorCodes.Storage.NotConfigured, _localizer[ErrorCodes.Storage.NotConfigured]);
        }

        var file = request.File;
        if (file is null)
        {
            return Error.Validation(ErrorCodes.User.ProfileImageRequired, _localizer[ErrorCodes.User.ProfileImageRequired]);
        }

        if (file.Length <= 0)
        {
            return Error.Validation(ErrorCodes.User.ProfileImageEmpty, _localizer[ErrorCodes.User.ProfileImageEmpty]);
        }

        if (file.Length > ProfileImageHelper.MaxFileSizeBytes)
        {
            return Error.Validation(ErrorCodes.User.ProfileImageTooLarge, _localizer[ErrorCodes.User.ProfileImageTooLarge]);
        }

        await using var stream = file.OpenReadStream();
        var header = new byte[12];
        var read = await stream.ReadAsync(header.AsMemory(0, header.Length), cancellationToken);
        if (!ProfileImageHelper.TryValidateImage(file.FileName, header.AsSpan(0, read), out var contentType, out var extension))
        {
            return Error.Validation(ErrorCodes.User.ProfileImageInvalidType, _localizer[ErrorCodes.User.ProfileImageInvalidType]);
        }

        stream.Position = 0;

        var user = await _userRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, cancellationToken);

        if (user is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);
        }

        var oldBlobKey = user.ProfileImageBlobKey;
        var newBlobKey = ProfileImageHelper.BuildBlobKey(userId, extension);

        await _blobStorage.UploadAsync(_privateContainer, newBlobKey, stream, contentType, cancellationToken);

        user.ProfileImageBlobKey = newBlobKey;
        user.UpdatedAt = DateTime.UtcNow;
        user.UpdatedBy = userId;

        try
        {
            await _userRepository.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            try
            {
                await _blobStorage.DeleteAsync(_privateContainer, newBlobKey, CancellationToken.None);
            }
            catch (Exception cleanupEx)
            {
                _logger.LogWarning(
                    cleanupEx,
                    "Failed to clean up orphaned profile image {BlobKey} for {UserId}",
                    newBlobKey,
                    userId);
            }

            throw;
        }

        if (!string.IsNullOrWhiteSpace(oldBlobKey) && oldBlobKey != newBlobKey)
        {
            try
            {
                await _blobStorage.DeleteAsync(_privateContainer, oldBlobKey, cancellationToken);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(
                    ex,
                    "Failed to delete old profile image {BlobKey} for {UserId}",
                    oldBlobKey,
                    userId);
            }
        }

        var response = await _userRepository.Get()
            .Where(u => u.Id == userId)
            .ProjectToType<UserResponse>()
            .FirstAsync(cancellationToken);

        ProfileImageHelper.ResolveUrl(response, _blobStorage, _privateContainer);
        return response;
    }
}
