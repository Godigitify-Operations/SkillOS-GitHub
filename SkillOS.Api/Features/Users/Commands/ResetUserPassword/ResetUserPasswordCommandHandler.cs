using SkillOS.Services.Errors;
using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Persistance.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Users.Commands.ResetUserPassword;

public class ResetUserPasswordCommandHandler : IRequestHandler<ResetUserPasswordCommand, ErrorOr<bool>>
{
    private readonly IUserRepository _userRepository;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<ResetUserPasswordCommandHandler> _logger;

    public ResetUserPasswordCommandHandler(IUserRepository userRepository, IStringLocalizer localizer, ILogger<ResetUserPasswordCommandHandler> logger)
    {
        _userRepository = userRepository;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<ErrorOr<bool>> Handle(ResetUserPasswordCommand request, CancellationToken cancellationToken)
    {
        var user = await _userRepository.GetByIdAsync(request.Id, cancellationToken);
        if (user is null)
            return Error.NotFound(ErrorCodes.User.NotFound, _localizer[ErrorCodes.User.NotFound, request.Id]);

        var (hash, salt) = PasswordHasher.HashPasswordWithSalt(request.NewPassword);
        user.PasswordHash = hash;
        user.PasswordSalt = salt;

        // Invalidate any outstanding refresh and access tokens so existing sessions cannot outlive the reset.
        user.RefreshToken          = null;
        user.RefreshTokenExpiresAt = null;
        user.TokensRevokedBefore   = DateTime.UtcNow;

        await _userRepository.UpdateAsync(user, cancellationToken);

        _logger.LogInformation("ResetUserPasswordCommandHandler:Handle: Reset password for user {UserId}", user.Id);
        return true;
    }
}
