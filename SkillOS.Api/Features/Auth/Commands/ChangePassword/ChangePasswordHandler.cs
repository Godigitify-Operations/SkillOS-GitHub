using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Utilities;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Auth.Commands.ChangePassword;

public sealed class ChangePasswordHandler : IRequestHandler<ChangePasswordCommand, ErrorOr<LoginResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly AppConfiguration _configuration;

    public ChangePasswordHandler(
        IUserRepository userRepository,
        UserContext userContext,
        IStringLocalizer localizer,
        AppConfiguration configuration)
    {
        _userRepository = userRepository;
        _userContext = userContext;
        _localizer = localizer;
        _configuration = configuration;
    }

    public async Task<ErrorOr<LoginResponse>> Handle(
        ChangePasswordCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        if (string.Equals(request.CurrentPassword, request.NewPassword, StringComparison.Ordinal))
        {
            return Error.Validation(
                ErrorCodes.User.PasswordSameAsCurrent,
                _localizer[ErrorCodes.User.PasswordSameAsCurrent]);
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

        var tokenExpiresAt = DateTime.UtcNow.AddMinutes(_configuration.Jwt.TokenExpirationMinutes);
        var refreshTokenExpiresAt = DateTime.UtcNow.AddHours(_configuration.Jwt.RefreshTokenExpirationInHours);
        var refreshToken = JwtTokenGenerator.GenerateRefreshToken();

        user.RefreshToken = JwtTokenGenerator.HashRefreshToken(refreshToken);
        user.RefreshTokenExpiresAt = refreshTokenExpiresAt;

        if (request.SignOutOtherDevices)
        {
            // Stamp strictly before the newly minted token's iat_ticks so the caller stays signed in
            // while every other access token issued before now is rejected.
            user.TokensRevokedBefore = DateTime.UtcNow.AddMilliseconds(-1);
        }

        await _userRepository.SaveChangesAsync(cancellationToken);

        return new LoginResponse
        {
            UserId = user.Id,
            Token = JwtTokenGenerator.GenerateToken(user),
            RefreshToken = refreshToken,
            TokenExpiresAt = tokenExpiresAt,
            RefreshTokenExpiresAt = refreshTokenExpiresAt,
        };
    }
}
