using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Services.Configuration;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Auth.Queries.GetMe;

public class GetMeHandler : IRequestHandler<GetMeQuery, ErrorOr<UserResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly IInstituteAdminInvitationRepository _instituteAdminInvitations;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _privateContainer;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<GetMeHandler> _logger;

    public GetMeHandler(
        IUserRepository userRepository,
        IInstituteAdminInvitationRepository instituteAdminInvitations,
        UserContext userContext,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer,
        ILogger<GetMeHandler> logger)
    {
        _userRepository = userRepository;
        _instituteAdminInvitations = instituteAdminInvitations;
        _userContext = userContext;
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<UserResponse>> Handle(GetMeQuery request, CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);

        var user = await _userRepository.Get()
            .Where(u => u.Id == userId)
            .ProjectToType<UserResponse>()
            .FirstOrDefaultAsync(cancellationToken);

        if (user is null)
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);

        if (string.IsNullOrWhiteSpace(user.FullName) || string.IsNullOrWhiteSpace(user.FirstName))
        {
            var adminInvite = await _instituteAdminInvitations.Get()
                .AsNoTracking()
                .Where(ai => !ai.IsDeleted && (ai.UserId == userId || (!string.IsNullOrEmpty(user.Email) && ai.Email == user.Email)))
                .OrderByDescending(ai => ai.AcceptedAt ?? ai.CreatedAt)
                .Select(ai => new { ai.FullName, ai.Phone })
                .FirstOrDefaultAsync(cancellationToken);

            if (adminInvite != null && !string.IsNullOrWhiteSpace(adminInvite.FullName))
            {
                var trimmed = adminInvite.FullName.Trim();
                user.FullName ??= trimmed;
                var parts = trimmed.Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
                user.FirstName ??= parts.Length > 0 ? parts[0] : null;
                user.LastName ??= parts.Length > 1 ? parts[1] : null;
                if (string.IsNullOrWhiteSpace(user.Phone) && !string.IsNullOrWhiteSpace(adminInvite.Phone))
                {
                    user.Phone = adminInvite.Phone;
                }
            }
        }

        ProfileImageHelper.ResolveUrl(user, _blobStorage, _privateContainer);
        return user;
    }
}
