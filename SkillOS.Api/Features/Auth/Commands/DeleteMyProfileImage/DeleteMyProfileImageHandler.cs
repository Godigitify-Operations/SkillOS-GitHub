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

namespace SkillOS.Api.Features.Auth.Commands.DeleteMyProfileImage;

public sealed class DeleteMyProfileImageHandler
    : IRequestHandler<DeleteMyProfileImageCommand, ErrorOr<UserResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<DeleteMyProfileImageHandler> _logger;
    private readonly string _privateContainer;

    public DeleteMyProfileImageHandler(
        IUserRepository userRepository,
        UserContext userContext,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer,
        ILogger<DeleteMyProfileImageHandler> logger)
    {
        _userRepository = userRepository;
        _userContext = userContext;
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<UserResponse>> Handle(
        DeleteMyProfileImageCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var user = await _userRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, cancellationToken);

        if (user is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);
        }

        var oldBlobKey = user.ProfileImageBlobKey;
        if (!string.IsNullOrWhiteSpace(oldBlobKey))
        {
            user.ProfileImageBlobKey = null;
            user.UpdatedAt = DateTime.UtcNow;
            user.UpdatedBy = userId;
            await _userRepository.SaveChangesAsync(cancellationToken);

            if (_blobStorage.IsConfigured)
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
        }

        var response = await _userRepository.Get()
            .Where(u => u.Id == userId)
            .ProjectToType<UserResponse>()
            .FirstAsync(cancellationToken);

        ProfileImageHelper.ResolveUrl(response, _blobStorage, _privateContainer);
        return response;
    }
}
