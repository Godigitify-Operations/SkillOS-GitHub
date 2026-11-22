using ErrorOr;
using SkillOS.Domain.Enum;
using SkillOS.Persistance;
using SkillOS.Persistance.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Services.Configuration;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.Registration.Commands.RegisterLearner;
using SkillOS.Api.Features.Registration.DTOs;
using SkillOS.Api.Features.Registration.Shared;

namespace SkillOS.Api.Features.Registration.Commands.VerifyCode;

/// <summary>
/// Checks a code against the newest unspent row for the address and turns it into proof of
/// address. Also answers USER_002 for a registered address — safe here, because only the mailbox
/// holder gets this far. Register re-checks regardless.
/// </summary>
public class VerifyCodeHandler : IRequestHandler<VerifyCodeCommand, ErrorOr<VerifyCodeResponse>>
{
    private readonly IVerificationCodeRepository _codes;
    private readonly IUserRepository _users;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<VerifyCodeHandler> _logger;
    private readonly VerificationOptions _settings;

    public VerifyCodeHandler(
        IVerificationCodeRepository codes,
        IUserRepository users,
        IStringLocalizer localizer,
        ILogger<VerifyCodeHandler> logger,
        AppConfiguration configuration)
    {
        _codes = codes;
        _users = users;
        _localizer = localizer;
        _logger = logger;
        _settings = configuration.Verification;
    }

    public async Task<ErrorOr<VerifyCodeResponse>> Handle(
        VerifyCodeCommand request,
        CancellationToken cancellationToken)
    {
        var destination = VerificationDestination.Normalize(request.Channel, request.Destination);
        var now = DateTime.UtcNow;

        if (request.Purpose.HasValue && !Enum.IsDefined(typeof(Domain.Enum.VerificationPurpose), request.Purpose.Value))
        {
            return Error.Validation(
                ErrorCodes.Validation.InvalidRequest,
                _localizer[ErrorCodes.Validation.InvalidRequest]);
        }

        // Get() is AsNoTracking, so writes go through UpdateAsync. FindFirstAsync can't order.
        var query = _codes.Get()
            .Where(c => c.IsActive
                     && c.Channel == request.Channel
                     && c.Destination == destination
                     && c.ConsumedAt == null);

        if (request.Purpose.HasValue)
        {
            query = query.Where(c => c.Purpose == request.Purpose.Value);
        }

        var entity = await query
            .OrderByDescending(c => c.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        if (entity is null)
        {
            return Error.NotFound(
                ErrorCodes.Verification.CodeNotFound,
                _localizer[ErrorCodes.Verification.CodeNotFound]);
        }

        if (entity.ExpiresAt <= now)
        {
            return Error.Validation(
                ErrorCodes.Verification.CodeExpired,
                _localizer[ErrorCodes.Verification.CodeExpired]);
        }

        // Checked before counting, so the cap is exact and the answer stays the same past it.
        if (entity.AttemptCount >= _settings.MaxAttempts)
        {
            return Error.Validation(
                ErrorCodes.Verification.TooManyAttempts,
                _localizer[ErrorCodes.Verification.TooManyAttempts]);
        }

        // Already verified and in its window (a double submit): return the same token, but the code must
        // still be correct.
        if (entity.VerifiedAt is not null)
        {
            var isCorrectOnReplay = PasswordHasher.VerifyPassword(request.Code, entity.CodeHash, entity.CodeSalt);
            if (!isCorrectOnReplay)
            {
                _logger.LogWarning("Incorrect verification code on replay for {Channel} on {Destination}.",
                    request.Channel, destination);

                return Error.Validation(
                    ErrorCodes.Verification.CodeInvalid,
                    _localizer[ErrorCodes.Verification.CodeInvalid]);
            }

            var taken = entity.Purpose == VerificationPurpose.Registration
                && await AddressAlreadyRegisteredAsync(request.Channel, destination, cancellationToken);
            return taken
                ? AlreadyRegistered(destination)
                : new VerifyCodeResponse { VerificationToken = entity.Id, ExpiresAt = entity.ExpiresAt };
        }

        // Atomic check-and-increment, so parallel attempts can't race past the cap.
        var rowsAffected = await _codes.Get()
            .Where(c => c.Id == entity.Id && c.AttemptCount < _settings.MaxAttempts)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.AttemptCount, c => c.AttemptCount + 1), cancellationToken);

        if (rowsAffected == 0)
        {
            return Error.Validation(
                ErrorCodes.Verification.TooManyAttempts,
                _localizer[ErrorCodes.Verification.TooManyAttempts]);
        }

        var isCorrect = PasswordHasher.VerifyPassword(request.Code, entity.CodeHash, entity.CodeSalt);

        if (!isCorrect)
        {
            _logger.LogWarning("Incorrect verification code for {Channel} on {Destination}.",
                request.Channel, destination);

            return Error.Validation(
                ErrorCodes.Verification.CodeInvalid,
                _localizer[ErrorCodes.Verification.CodeInvalid]);
        }

        // Only after the code check, so it only answers for an address whose code the caller read.
        if (entity.Purpose == VerificationPurpose.Registration &&
            await AddressAlreadyRegisteredAsync(request.Channel, destination, cancellationToken))
        {
            _logger.LogInformation("Verification stopped: {Channel} already belongs to an account.", request.Channel);
            return AlreadyRegistered(destination);
        }

        entity.VerifiedAt = now;

        // Re-based to the proof window, not extended from the code's expiry.
        entity.ExpiresAt = now.AddMinutes(_settings.VerifiedTokenMinutes);

        await _codes.UpdateAsync(entity, cancellationToken);

        _logger.LogInformation("VerifyCodeHandler:Handle: {Channel} verified.", request.Channel);

        return new VerifyCodeResponse
        {
            VerificationToken = entity.Id,
            ExpiresAt = entity.ExpiresAt,
        };
    }

    /// <summary>
    /// Uses RegisterLearnerHandler's predicates so verify and register can't disagree. Phone is always
    /// false: nothing can verify a number yet.
    /// </summary>
    private Task<bool> AddressAlreadyRegisteredAsync(
        VerificationChannel channel,
        string destination,
        CancellationToken cancellationToken) =>
        channel == VerificationChannel.Email
            ? _users.Get()
                .IgnoreQueryFilters([ApplicationDbContext.SoftDeleteQueryFilter])
                .AnyAsync(RegisterLearnerHandler.EmailTaken(destination), cancellationToken)
            : Task.FromResult(false);

    private ErrorOr<VerifyCodeResponse> AlreadyRegistered(string destination) =>
        Error.Conflict(
            ErrorCodes.User.EmailAlreadyExists,
            _localizer[ErrorCodes.User.EmailAlreadyExists, destination]);
}
