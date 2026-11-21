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
        // Matched case-insensitively. Registration stores the email lowercased as the username, so
        // an exact comparison rejects the very string the user typed into the signup form one
        // screen earlier — as "invalid credentials", which reads as a forgotten password rather
        // than as a casing rule nobody was told about. Lowering both sides rather than only the
        // input keeps any mixed-case username an administrator created working too.
        var identifier = request.LoginIdentifier.ToLower();
        var user = await _userRepository.FindFirstAsync(
            x => x.UserName.ToLower() == identifier || (x.Email != null && x.Email.ToLower() == identifier), cancellationToken);

        // A missing user and a bad password return the SAME error — distinguishing them would let an
        // unauthenticated caller enumerate valid usernames.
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
