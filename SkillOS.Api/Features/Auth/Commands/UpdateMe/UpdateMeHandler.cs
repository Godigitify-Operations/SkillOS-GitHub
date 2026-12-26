using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Registration.Shared;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMe;

public sealed class UpdateMeHandler : IRequestHandler<UpdateMeCommand, ErrorOr<UserResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly IInstituteAdminInvitationRepository _instituteAdminInvitations;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _privateContainer;
    private readonly IStringLocalizer _localizer;

    public UpdateMeHandler(
        IUserRepository userRepository,
        IInstituteAdminInvitationRepository instituteAdminInvitations,
        UserContext userContext,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _userRepository = userRepository;
        _instituteAdminInvitations = instituteAdminInvitations;
        _userContext = userContext;
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _localizer = localizer;
    }

    public async Task<ErrorOr<UserResponse>> Handle(
        UpdateMeCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var user = await _userRepository.Get()
            .AsTracking()
            .Include(u => u.Learner)
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, cancellationToken);

        if (user is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);
        }

        var first = request.FirstName?.Trim();
        var last = request.LastName?.Trim();
        var normalizedPhone = string.IsNullOrWhiteSpace(request.Phone)
            ? null
            : VerificationDestination.NormalizePhone(request.Phone);
        var location = string.IsNullOrWhiteSpace(request.Location) ? null : request.Location.Trim();
        var state = string.IsNullOrWhiteSpace(request.State) ? null : request.State.Trim();

        if (!string.Equals(normalizedPhone, user.Phone, StringComparison.Ordinal))
        {
            if (normalizedPhone is not null)
            {
                var phoneTaken = await _userRepository.Get()
                    .AnyAsync(u => !u.IsDeleted && u.Id != userId && u.Phone == normalizedPhone, cancellationToken);
                if (phoneTaken)
                {
                    return Error.Conflict(
                        ErrorCodes.User.PhoneAlreadyExists,
                        _localizer[ErrorCodes.User.PhoneAlreadyExists, normalizedPhone]);
                }
            }

            user.Phone = normalizedPhone;
        }

        if (user.Learner != null)
        {
            user.Learner.FirstName = string.IsNullOrWhiteSpace(first) ? null : first;
            user.Learner.LastName = string.IsNullOrWhiteSpace(last) ? null : last;
            user.Learner.FullName = $"{first} {last}".Trim();
            user.Learner.Location = location;
            user.Learner.State = state;
        }
        else
        {
            var combinedName = $"{first} {last}".Trim();
            if (!string.IsNullOrWhiteSpace(combinedName))
            {
                user.UserName = combinedName;
            }

            var adminInvite = await _instituteAdminInvitations.Get()
                .AsTracking()
                .Where(ai => !ai.IsDeleted && (ai.UserId == userId || (!string.IsNullOrEmpty(user.Email) && ai.Email == user.Email)))
                .OrderByDescending(ai => ai.AcceptedAt ?? ai.CreatedAt)
                .FirstOrDefaultAsync(cancellationToken);

            if (adminInvite != null)
            {
                if (!string.IsNullOrWhiteSpace(combinedName))
                {
                    adminInvite.FullName = combinedName;
                }
                adminInvite.Phone = normalizedPhone;
            }
        }

        await _userRepository.SaveChangesAsync(cancellationToken);

        var updated = await _userRepository.Get()
            .Where(u => u.Id == userId)
            .ProjectToType<UserResponse>()
            .FirstAsync(cancellationToken);

        if (string.IsNullOrWhiteSpace(updated.FullName) || string.IsNullOrWhiteSpace(updated.FirstName))
        {
            var adminInvite = await _instituteAdminInvitations.Get()
                .AsNoTracking()
                .Where(ai => !ai.IsDeleted && (ai.UserId == userId || (!string.IsNullOrEmpty(updated.Email) && ai.Email == updated.Email)))
                .OrderByDescending(ai => ai.AcceptedAt ?? ai.CreatedAt)
                .Select(ai => new { ai.FullName, ai.Phone })
                .FirstOrDefaultAsync(cancellationToken);

            if (adminInvite != null && !string.IsNullOrWhiteSpace(adminInvite.FullName))
            {
                var trimmed = adminInvite.FullName.Trim();
                updated.FullName ??= trimmed;
                var parts = trimmed.Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
                updated.FirstName ??= parts.Length > 0 ? parts[0] : null;
                updated.LastName ??= parts.Length > 1 ? parts[1] : null;
            }
        }

        ProfileImageHelper.ResolveUrl(updated, _blobStorage, _privateContainer);
        return updated;
    }
}
