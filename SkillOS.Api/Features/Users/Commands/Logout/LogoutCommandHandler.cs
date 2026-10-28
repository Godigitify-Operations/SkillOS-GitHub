using System;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Users.Commands.Logout;

public class LogoutCommandHandler : IRequestHandler<LogoutCommand, ErrorOr<bool>>
{
    private readonly IUserRepository _userRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<LogoutCommandHandler> _logger;

    public LogoutCommandHandler(
        IUserRepository userRepository,
        UserContext userContext,
        IStringLocalizer localizer,
        ILogger<LogoutCommandHandler> logger)
    {
        _userRepository = userRepository;
        _userContext = userContext;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<bool>> Handle(LogoutCommand request, CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);

        var user = await _userRepository.GetByIdAsync(userId, cancellationToken);
        if (user is null)
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, userId]);

        user.RefreshToken = null;
        user.RefreshTokenExpiresAt = null;
        user.TokensRevokedBefore = DateTime.UtcNow;
        await _userRepository.UpdateAsync(user, cancellationToken);

        _logger.LogInformation("LogoutCommandHandler: User {UserId} logged out and tokens revoked", userId);
        return true;
    }
}
