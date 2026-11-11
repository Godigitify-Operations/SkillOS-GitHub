using System;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.Registration;
using SkillOS.Domain.Enum;
using SkillOS.Domain.User;
using SkillOS.Persistance.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Users.Commands.SelfResetPassword;

public class SelfResetPasswordCommandHandler : IRequestHandler<SelfResetPasswordCommand, ErrorOr<bool>>
{
    private readonly IUserRepository _users;
    private readonly IVerificationCodeRepository _codes;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<SelfResetPasswordCommandHandler> _logger;
    private readonly VerificationOptions _settings;

    public SelfResetPasswordCommandHandler(
        IUserRepository users,
        IVerificationCodeRepository codes,
        IStringLocalizer localizer,
        ILogger<SelfResetPasswordCommandHandler> logger,
        AppConfiguration configuration)
    {
        _users = users;
        _codes = codes;
        _localizer = localizer;
        _logger = logger;
        _settings = configuration.Verification;
    }

    public async Task<ErrorOr<bool>> Handle(SelfResetPasswordCommand request, CancellationToken cancellationToken)
    {
        var destination = VerificationDestination.NormalizeEmail(request.Email);
        var now = DateTime.UtcNow;

        VerificationCode? codeEntity = null;

        if (request.VerificationToken.HasValue)
        {
            codeEntity = await _codes.FindFirstAsync(
                c => c.Id == request.VerificationToken.Value
                  && c.Channel == VerificationChannel.Email
                  && c.Purpose == VerificationPurpose.PasswordReset
                  && c.Destination == destination
                  && c.VerifiedAt != null
                  && c.ConsumedAt == null
                  && c.ExpiresAt > now,
                cancellationToken);

            if (codeEntity is null)
            {
                return Error.Validation(
                    ErrorCodes.Verification.NotVerified,
                    _localizer[ErrorCodes.Verification.NotVerified, VerificationDestination.Describe(VerificationChannel.Email)]);
            }
        }
        else if (!string.IsNullOrWhiteSpace(request.Code))
        {
            codeEntity = await _codes.Get()
                .Where(c => c.IsActive
                         && c.Channel == VerificationChannel.Email
                         && c.Purpose == VerificationPurpose.PasswordReset
                         && c.Destination == destination
                         && c.ConsumedAt == null
                         && c.ExpiresAt > now)
                .OrderByDescending(c => c.CreatedAt)
                .FirstOrDefaultAsync(cancellationToken);

            if (codeEntity is null)
            {
                return Error.NotFound(
                    ErrorCodes.Verification.CodeNotFound,
                    _localizer[ErrorCodes.Verification.CodeNotFound]);
            }

            // Atomic check-and-increment in the database to prevent concurrent guessing past MaxAttempts
            var rowsAffected = await _codes.Get()
                .Where(c => c.Id == codeEntity.Id && c.AttemptCount < _settings.MaxAttempts)
                .ExecuteUpdateAsync(s => s.SetProperty(c => c.AttemptCount, c => c.AttemptCount + 1), cancellationToken);

            if (rowsAffected == 0)
            {
                return Error.Validation(
                    ErrorCodes.Verification.TooManyAttempts,
                    _localizer[ErrorCodes.Verification.TooManyAttempts]);
            }

            var isCorrect = PasswordHasher.VerifyPassword(request.Code, codeEntity.CodeHash, codeEntity.CodeSalt);

            if (!isCorrect)
            {
                _logger.LogWarning("Incorrect password reset verification code for {Destination}.", destination);

                return Error.Validation(
                    ErrorCodes.Verification.CodeInvalid,
                    _localizer[ErrorCodes.Verification.CodeInvalid]);
            }

            codeEntity.VerifiedAt = now;
        }
        else
        {
            return Error.Validation(
                ErrorCodes.Validation.Required,
                _localizer[ErrorCodes.Validation.Required]);
        }

        // Once the proof is validated, load the user account
        var user = await _users.Get()
            .FirstOrDefaultAsync(u => (u.Email != null && u.Email.ToLower() == destination)
                                   || u.UserName.ToLower() == destination, cancellationToken);

        if (user is null)
        {
            _logger.LogWarning("Valid verification proof presented for non-existent user {Destination}", destination);
            return Error.Validation(
                ErrorCodes.Verification.NotVerified,
                _localizer[ErrorCodes.Verification.NotVerified, VerificationDestination.Describe(VerificationChannel.Email)]);
        }

        // Generate new hash and salt
        var (hash, salt) = PasswordHasher.HashPasswordWithSalt(request.NewPassword);
        user.PasswordHash = hash;
        user.PasswordSalt = salt;

        // Invalidate existing sessions and access tokens
        user.RefreshToken = null;
        user.RefreshTokenExpiresAt = null;
        user.TokensRevokedBefore = now;

        // Atomically consume verification code and save updated password in one transaction.
        // If the password update fails, the proof consumption rolls back so the reset can be retried.
        await using var tx = await _users.BeginTransactionAsync(cancellationToken);

        // Atomically consume verification code and record VerifiedAt for security audit log
        var consumed = await _codes.Get()
            .Where(c => c.Id == codeEntity.Id && c.ConsumedAt == null)
            .ExecuteUpdateAsync(s => s
                .SetProperty(c => c.VerifiedAt, c => c.VerifiedAt ?? now)
                .SetProperty(c => c.ConsumedAt, now)
                .SetProperty(c => c.IsActive, false), cancellationToken);

        if (consumed == 0)
        {
            _logger.LogWarning("Verification proof for {Destination} was already consumed by a concurrent request.", destination);
            return Error.Validation(
                ErrorCodes.Verification.NotVerified,
                _localizer[ErrorCodes.Verification.NotVerified, VerificationDestination.Describe(VerificationChannel.Email)]);
        }

        try
        {
            await _users.UpdateAsync(user, cancellationToken);
            await tx.CommitAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            await tx.RollbackAsync(cancellationToken);
            _logger.LogError(ex, "Failed to update password for user {UserId}; rolled back verification code consumption", user.Id);
            throw;
        }

        _logger.LogInformation("SelfResetPasswordCommandHandler: Successfully reset password for user {UserId}", user.Id);
        return true;
    }
}
