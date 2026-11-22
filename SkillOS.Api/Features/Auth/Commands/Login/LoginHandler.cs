using MediatR;
using ErrorOr;
using SkillOS.Persistance.Interfaces;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Persistance.Common;
using SkillOS.Api.Utilities;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.Login;

public class LoginHandler : IRequestHandler<LoginCommand, ErrorOr<LoginResponse>>
{
    private readonly IUserRepository _userRepository;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<LoginHandler> _logger;
    private readonly AppConfiguration _configuration;

    public LoginHandler(
        IUserRepository userRepository,
        IStringLocalizer localizer,
        ILogger<LoginHandler> logger,
        AppConfiguration configuration)
    {
        _userRepository = userRepository;
        _localizer      = localizer;
        _logger         = logger;
        _configuration  = configuration;
    }

    public async Task<ErrorOr<LoginResponse>> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        // Case-insensitive: registration stores the email lowercased as the username.
        var identifier = request.LoginIdentifier.ToLower();
        var user = await _userRepository.FindFirstAsync(
            x => x.UserName.ToLower() == identifier || (x.Email != null && x.Email.ToLower() == identifier), cancellationToken);

        // Same error for unknown user and wrong password, so usernames can't be enumerated.
        if (user == null || !PasswordHasher.VerifyPassword(request.Password, user.PasswordHash, user.PasswordSalt))
        {
            _logger.LogWarning("LoginHandler:Handle: Invalid credentials for {Identifier}", request.LoginIdentifier);
            return Error.Unauthorized(ErrorCodes.User.InvalidCredentials, _localizer[ErrorCodes.User.InvalidCredentials]);
        }

        if (!user.IsActive)
        {
            _logger.LogWarning("LoginHandler:Handle: Inactive account {UserName}", user.UserName);
            return Error.Unauthorized(ErrorCodes.User.AccountInactive, _localizer[ErrorCodes.User.AccountInactive]);
        }

        var tokenExpiresAt        = DateTime.UtcNow.AddMinutes(_configuration.Jwt.TokenExpirationMinutes);
        var refreshTokenExpiresAt = DateTime.UtcNow.AddHours(_configuration.Jwt.RefreshTokenExpirationInHours);

        var refreshToken = JwtTokenGenerator.GenerateRefreshToken();
        user.RefreshToken          = JwtTokenGenerator.HashRefreshToken(refreshToken);
        user.RefreshTokenExpiresAt = refreshTokenExpiresAt;
        await _userRepository.UpdateAsync(user, cancellationToken);

        return new LoginResponse
        {
            UserId                = user.Id,
            Token                 = JwtTokenGenerator.GenerateToken(user),
            RefreshToken          = refreshToken,
            TokenExpiresAt        = tokenExpiresAt,
            RefreshTokenExpiresAt = refreshTokenExpiresAt,
        };
    }
}
