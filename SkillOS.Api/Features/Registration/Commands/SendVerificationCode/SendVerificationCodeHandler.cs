using ErrorOr;
using SkillOS.Domain.User;
using SkillOS.Persistance;
using SkillOS.Persistance.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using SkillOS.Services.Verification.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Services.Configuration;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.Registration.DTOs;
using SkillOS.Api.Features.Registration.Shared;

namespace SkillOS.Api.Features.Registration.Commands.SendVerificationCode;

/// <summary>
/// Issues and sends a code. Anonymous, so the rate limits are the security control — keyed on the
/// destination, not the IP. Never reveals whether the address is registered.
/// </summary>
public class SendVerificationCodeHandler
    : IRequestHandler<SendVerificationCodeCommand, ErrorOr<SendVerificationCodeResponse>>
{
    private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, SemaphoreSlim> DestinationLocks = new();

    private readonly IVerificationCodeRepository _codes;
    private readonly IUserRepository _users;
    private readonly IVerificationCodeSender _sender;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<SendVerificationCodeHandler> _logger;
    private readonly VerificationOptions _settings;
    private readonly ApplicationDbContext _dbContext;

    public SendVerificationCodeHandler(
        IVerificationCodeRepository codes,
        IUserRepository users,
        IVerificationCodeSender sender,
        IStringLocalizer localizer,
        ILogger<SendVerificationCodeHandler> logger,
        AppConfiguration configuration,
        ApplicationDbContext dbContext)
    {
        _codes = codes;
        _users = users;
        _sender = sender;
        _localizer = localizer;
        _logger = logger;
        _settings = configuration.Verification;
        _dbContext = dbContext;
    }

    public async Task<ErrorOr<SendVerificationCodeResponse>> Handle(
        SendVerificationCodeCommand request,
        CancellationToken cancellationToken)
    {
        var destination = VerificationDestination.Normalize(request.Channel, request.Destination);

        // Checked before generating a code, so an unavailable channel doesn't claim "we sent you a code".
        if (!_sender.IsChannelAvailable(request.Channel))
        {
            return Error.Validation(
                ErrorCodes.Verification.ChannelUnavailable,
                _localizer[ErrorCodes.Verification.ChannelUnavailable]);
        }

        if (!Enum.IsDefined(typeof(Domain.Enum.VerificationPurpose), request.Purpose))
        {
            return Error.Validation(
                ErrorCodes.Validation.InvalidRequest,
                _localizer[ErrorCodes.Validation.InvalidRequest]);
        }

        var lockKey = $"{request.Channel}:{destination}";
        var gate = DestinationLocks.GetOrAdd(lockKey, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(cancellationToken);

        try
        {
            // Password reset for an unknown account: generic success, no code — no enumeration.
            if (request.Purpose == Domain.Enum.VerificationPurpose.PasswordReset)
            {
                var userExists = await _users.Get()
                    .AnyAsync(u => (u.Email != null && u.Email.ToLower() == destination)
                                || u.UserName.ToLower() == destination, cancellationToken);

                if (!userExists)
                {
                    _logger.LogInformation("Password reset code requested for non-existent account: {Destination}", destination);
                    return new SendVerificationCodeResponse
                    {
                        ExpiresAt = DateTime.UtcNow.AddMinutes(_settings.CodeExpiryMinutes),
                        ResendAvailableAt = DateTime.UtcNow.AddSeconds(_settings.ResendCooldownSeconds),
                    };
                }
            }

            var now = DateTime.UtcNow;

            // Postgres advisory lock, so concurrent sends across instances are serialized.
            await using var tx = _dbContext.Database.IsRelational()
                ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
                : null;

            if (tx is not null)
            {
                await _dbContext.Database.ExecuteSqlRawAsync(
                    "SELECT pg_advisory_xact_lock(hashtext({0}))",
                    new object[] { lockKey },
                    cancellationToken);
            }

            var recent = await _codes.Get()
                .AsNoTracking()
                .Where(c => c.Channel == request.Channel
                         && c.Destination == destination
                         && c.CreatedAt > now.AddHours(-1))
                .Select(c => c.CreatedAt)
                .ToListAsync(cancellationToken);

            if (recent.Count >= _settings.MaxSendsPerHour)
            {
                _logger.LogWarning(
                    "Verification send limit reached for {Channel} destination (last hour: {Count}).",
                    request.Channel, recent.Count);

                return Error.Validation(
                    ErrorCodes.Verification.SendLimitReached,
                    _localizer[ErrorCodes.Verification.SendLimitReached]);
            }

            var lastSentAt = recent.Count > 0 ? recent.Max() : (DateTime?)null;
            if (lastSentAt is not null && lastSentAt.Value.AddSeconds(_settings.ResendCooldownSeconds) > now)
            {
                return Error.Validation(
                    ErrorCodes.Verification.ResendTooSoon,
                    _localizer[ErrorCodes.Verification.ResendTooSoon]);
            }

            var code = VerificationDestination.GenerateCode();
            var (hash, salt) = PasswordHasher.HashPasswordWithSalt(code);

            var entity = new VerificationCode
            {
                // v4, not CreateVersion7: the id is a bearer token and v7 leaks its issue time.
                Id = Guid.NewGuid(),
                Channel = request.Channel,
                Purpose = request.Purpose,
                Destination = destination,
                CodeHash = hash,
                CodeSalt = salt,
                ExpiresAt = now.AddMinutes(_settings.CodeExpiryMinutes),
                IsActive = true,
            };

            // Saved before sending, so the rate limit counts failed sends too.
            await _codes.AddAsync(entity, cancellationToken);

            if (tx is not null)
            {
                await tx.CommitAsync(cancellationToken);
            }

            var dispatch = await _sender.SendAsync(
                request.Channel, destination, code, _settings.CodeExpiryMinutes, cancellationToken);

            if (!dispatch.IsDelivered)
            {
                // Retire this undelivered code but keep the previous one usable.
                await _codes.Get()
                    .Where(c => c.Id == entity.Id && c.ConsumedAt == null)
                    .ExecuteUpdateAsync(s => s
                        .SetProperty(c => c.IsActive, false), cancellationToken);

                _logger.LogError("Verification code for {Channel} was not delivered: {Reason}",
                    request.Channel, dispatch.Reason);

                return dispatch.IsChannelAvailable
                    ? Error.Failure(ErrorCodes.Verification.DeliveryFailed, _localizer[ErrorCodes.Verification.DeliveryFailed])
                    : Error.Validation(ErrorCodes.Verification.ChannelUnavailable, _localizer[ErrorCodes.Verification.ChannelUnavailable]);
            }

            // Retire older codes only once ACS has accepted the replacement.
            await _codes.Get()
                .Where(c => c.Id != entity.Id
                         && c.Channel == request.Channel
                         && c.Destination == destination
                         && c.Purpose == request.Purpose
                         && c.ConsumedAt == null)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(c => c.IsActive, false), cancellationToken);

            return new SendVerificationCodeResponse
            {
                ExpiresAt = entity.ExpiresAt,
                ResendAvailableAt = now.AddSeconds(_settings.ResendCooldownSeconds),
            };
        }
        finally
        {
            gate.Release();
        }
    }
}
