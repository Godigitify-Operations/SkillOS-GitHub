using System.Text.RegularExpressions;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.ChangePassword;

public sealed class ChangePasswordHandler : IRequestHandler<ChangePasswordCommand, ErrorOr<bool>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public ChangePasswordHandler(
        IUserRepository userRepository,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _userRepository = userRepository;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<bool>> Handle(
        ChangePasswordCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        if (string.IsNullOrWhiteSpace(request.CurrentPassword))
        {
            return Error.Validation(ErrorCodes.User.PasswordRequired, _localizer[ErrorCodes.User.PasswordRequired]);
        }

        if (string.Equals(request.CurrentPassword, request.NewPassword, StringComparison.Ordinal))
        {
            return Error.Validation(ErrorCodes.Validation.InvalidFormat, "New password cannot be the same as your current password.");
        }

        if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 8)
        {
            return Error.Validation(ErrorCodes.Institute.InvitePasswordTooShort, _localizer[ErrorCodes.Institute.InvitePasswordTooShort]);
        }

        if (!Regex.IsMatch(request.NewPassword, "[A-Z]"))
        {
            return Error.Validation(ErrorCodes.Institute.InvitePasswordUppercase, _localizer[ErrorCodes.Institute.InvitePasswordUppercase]);
        }

        if (!Regex.IsMatch(request.NewPassword, "[0-9]"))
        {
            return Error.Validation(ErrorCodes.Institute.InvitePasswordNumber, _localizer[ErrorCodes.Institute.InvitePasswordNumber]);
        }

        if (!Regex.IsMatch(request.NewPassword, "[^a-zA-Z0-9]"))
        {
            return Error.Validation(ErrorCodes.Institute.InvitePasswordSymbol, _localizer[ErrorCodes.Institute.InvitePasswordSymbol]);
        }

        var user = await _userRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, cancellationToken);

        if (user is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);
        }

        if (string.IsNullOrEmpty(user.PasswordHash) ||
            string.IsNullOrEmpty(user.PasswordSalt) ||
            !PasswordHasher.VerifyPassword(request.CurrentPassword, user.PasswordHash, user.PasswordSalt))
        {
            return Error.Validation(ErrorCodes.User.InvalidPassword, _localizer[ErrorCodes.User.InvalidPassword]);
        }

        var (hash, salt) = PasswordHasher.HashPasswordWithSalt(request.NewPassword);
        user.PasswordHash = hash;
        user.PasswordSalt = salt;

        if (request.SignOutOtherDevices)
        {
            user.RefreshToken = null;
            user.RefreshTokenExpiresAt = null;
            user.TokensRevokedBefore = DateTime.UtcNow;
        }

        await _userRepository.SaveChangesAsync(cancellationToken);
        return true;
    }
}
