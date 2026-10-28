using MediatR;
using ErrorOr;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Persistance.Interfaces;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Api.Utilities;

namespace SkillOS.Api.Features.Users.Commands.Login.RefreshToken;

public class RefreshTokenCommandHandler : IRequestHandler<RefreshTokenCommand, ErrorOr<LoginResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<RefreshTokenCommandHandler> _logger;
    private readonly AppConfiguration _configuration;

    public RefreshTokenCommandHandler(
        IUserRepository userRepository,
        IStringLocalizer localizer,
        ILogger<RefreshTokenCommandHandler> logger,
        AppConfiguration configuration)
    {
        _userRepository = userRepository;
        _localizer      = localizer;
        _logger         = logger;
        _configuration  = configuration;
    }

    public async Task<ErrorOr<LoginResponse>> Handle(RefreshTokenCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.RefreshToken))
        {
            _logger.LogWarning("RefreshTokenCommandHandler:Handle: Empty refresh token provided");
            return Error.Unauthorized(ErrorCodes.User.InvalidRefreshToken, _localizer[ErrorCodes.User.InvalidRefreshToken]);
        }

        // The database only holds SHA-256 hashes. Hash the caller's incoming token to find the matching user row.
        var hashedToken = JwtTokenGenerator.HashRefreshToken(request.RefreshToken);

        var user = await _userRepository.FindFirstAsync(
            x => x.RefreshToken == hashedToken,
            cancellationToken);

        if (user is null)
        {
            _logger.LogWarning("RefreshTokenCommandHandler:Handle: Refresh token not recognised");
            return Error.Unauthorized(ErrorCodes.User.InvalidRefreshToken, _localizer[ErrorCodes.User.InvalidRefreshToken]);
        }

        if (user.RefreshTokenExpiresAt is null || user.RefreshTokenExpiresAt <= DateTime.UtcNow)
        {
            _logger.LogWarning("RefreshTokenCommandHandler:Handle: Refresh token expired for {UserId}", user.Id);
            return Error.Unauthorized(ErrorCodes.User.RefreshTokenExpired, _localizer[ErrorCodes.User.RefreshTokenExpired]);
        }

        if (!user.IsActive)
            return Error.Unauthorized(ErrorCodes.User.AccountInactive, _localizer[ErrorCodes.User.AccountInactive]);

        var tokenExpiresAt        = DateTime.UtcNow.AddMinutes(_configuration.Jwt.TokenExpirationMinutes);
        var refreshTokenExpiresAt = DateTime.UtcNow.AddHours(_configuration.Jwt.RefreshTokenExpirationInHours);

        // Rotate the refresh token on every renewal atomically using Compare-And-Swap (CAS).
        // This guarantees distributed race safety across multiple server instances without in-memory state.
        var newRefreshToken = JwtTokenGenerator.GenerateRefreshToken();
        var newHashedToken = JwtTokenGenerator.HashRefreshToken(newRefreshToken);

        var rotated = await _userRepository.RotateRefreshTokenAsync(
            user.Id,
            hashedToken,
            newHashedToken,
            refreshTokenExpiresAt,
            cancellationToken);

        if (!rotated)
        {
            _logger.LogWarning("RefreshTokenCommandHandler:Handle: Concurrent rotation race detected for user {UserId}", user.Id);
            return Error.Unauthorized(ErrorCodes.User.InvalidRefreshToken, _localizer[ErrorCodes.User.InvalidRefreshToken]);
        }

        return new LoginResponse
        {
            UserId                = user.Id,
            Token                 = JwtTokenGenerator.GenerateToken(user),
            RefreshToken          = newRefreshToken,
            TokenExpiresAt        = tokenExpiresAt,
            RefreshTokenExpiresAt = refreshTokenExpiresAt,
        };
    }
}
