using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMyLanguage;

public sealed class UpdateMyLanguageHandler : IRequestHandler<UpdateMyLanguageCommand, ErrorOr<UserResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _privateContainer;
    private readonly IStringLocalizer _localizer;

    public UpdateMyLanguageHandler(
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

    public async Task<ErrorOr<UserResponse>> Handle(
        UpdateMyLanguageCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var code = request.LanguageCode?.Trim().ToLowerInvariant();
        if (code is not (LanguageCodes.English or LanguageCodes.Hindi))
        {
            return Error.Validation(ErrorCodes.Validation.InvalidFormat, "Unsupported language code.");
        }

        var user = await _userRepository.Get()
            .AsTracking()
            .Include(u => u.Learner)
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, cancellationToken);

        if (user is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);
        }

        user.LanguageCode = code;
        user.UpdatedAt = DateTime.UtcNow;
        user.UpdatedBy = userId;

        _userRepository.Update(user);
        await _userRepository.SaveChangesAsync(cancellationToken);

        var response = user.Adapt<UserResponse>();
        ProfileImageHelper.ResolveUrl(response, _blobStorage, _privateContainer);
        return response;
    }
}
