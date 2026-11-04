using ErrorOr;
using SkillOS.Api.Features.Registration.DTOs;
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

namespace SkillOS.Api.Features.Registration.Commands.SendVerificationCode;

/// <summary>
/// Issues a code and sends it.
///
/// ## This endpoint is anonymous, so the rate limit is the security control
///
/// Anyone on the internet can call it, and every successful call sends a message somebody did not
/// ask for and puts a charge on the ACS bill. Two limits, both keyed on the DESTINATION rather than
/// on the caller's IP: an attacker rotates addresses trivially, but the person being spammed is
/// pinned by their own inbox, and it is their inbox the limit exists to protect.
///
/// ## It never says whether the address is already registered
///
/// Checking would make this a free account-enumeration oracle: a loop over a leaked address list
/// tells you who has an account here, unauthenticated, in one request each. The conflict surfaces
/// at the register step instead, where the caller has already proven they hold the mailbox.
/// </summary>
public class SendVerificationCodeCommandHandler
    : IRequestHandler<SendVerificationCodeCommand, ErrorOr<SendVerificationCodeResponse>>
{
    private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, SemaphoreSlim> DestinationLocks = new();

    private readonly IVerificationCodeRepository _codes;
    private readonly IUserRepository _users;
    private readonly IVerificationCodeSender _sender;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<SendVerificationCodeCommandHandler> _logger;
    private readonly VerificationOptions _settings;
    private readonly ApplicationDbContext _dbContext;

    public SendVerificationCodeCommandHandler(
        IVerificationCodeRepository codes,
        IUserRepository users,
        IVerificationCodeSender sender,
        IStringLocalizer localizer,
        ILogger<SendVerificationCodeCommandHandler> logger,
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

        // Asked before a code is generated. An unavailable channel otherwise costs a database row
        // and a stored secret that nothing could ever spend — and answers "we sent you a code",
        // which is a lie the user waits on.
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
            // Anti-enumeration: For password reset, if the account does not exist, do NOT leak 404.
            // Return a generic success response without generating or sending a code.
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

            // Distributed coordination across multiple API instances using Postgres transaction advisory lock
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
                // v4 rather than the CreateVersion7 used elsewhere — this id is handed to the client as
                // a bearer token, and v7 leaks the issue time into it. See the note on VerificationCode.
                Id = Guid.NewGuid(),
                Channel = request.Channel,
                Purpose = request.Purpose,
                Destination = destination,
                CodeHash = hash,
                CodeSalt = salt,
                ExpiresAt = now.AddMinutes(_settings.CodeExpiryMinutes),
                IsActive = true,
            };

            // Saved BEFORE the send, deliberately. The row is what the rate limit counts, so a caller
            // who hammers a failing provider still gets throttled — save-after-send would leave the
            // most expensive path (repeated provider calls) completely unmetered. The cost is that a
            // failed send burns one of the hour's five attempts, which is the right way round.
            await _codes.AddAsync(entity, cancellationToken);

            if (tx is not null)
            {
                await tx.CommitAsync(cancellationToken);
            }

            var dispatch = await _sender.SendAsync(
                request.Channel, destination, code, _settings.CodeExpiryMinutes, cancellationToken);

            if (!dispatch.IsDelivered)
            {
                // The new code was persisted before delivery so failed sends still count toward
                // rate limits. Retire that undelivered code, but keep the user's previous code
                // usable so a provider outage does not strand them.
                await _codes.Get()
                    .Where(c => c.Id == entity.Id && c.ConsumedAt == null)
                    .ExecuteUpdateAsync(s => s
                        .SetProperty(c => c.IsActive, false)
                        .SetProperty(c => c.ConsumedAt, now), cancellationToken);

                _logger.LogError("Verification code for {Channel} was not delivered: {Reason}",
                    request.Channel, dispatch.Reason);

                return dispatch.IsChannelAvailable
                    ? Error.Failure(ErrorCodes.Verification.DeliveryFailed, _localizer[ErrorCodes.Verification.DeliveryFailed])
                    : Error.Validation(ErrorCodes.Verification.ChannelUnavailable, _localizer[ErrorCodes.Verification.ChannelUnavailable]);
            }

            // Retire prior codes only after ACS has accepted the replacement. If delivery fails,
            // the failed row above is retired while the last delivered code remains usable.
            await _codes.Get()
                .Where(c => c.Id != entity.Id
                         && c.Channel == request.Channel
                         && c.Destination == destination
                         && c.Purpose == request.Purpose
                         && c.ConsumedAt == null)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(c => c.IsActive, false)
                    .SetProperty(c => c.ConsumedAt, now), cancellationToken);

            return new SendVerificationCodeResponse
            {
                ExpiresAt = entity.ExpiresAt,
                ResendAvailableAt = now.AddSeconds(_settings.ResendCooldownSeconds),
            };
        }
        finally
        {
            gate.Release();
            if (gate.CurrentCount == 1)
            {
                DestinationLocks.TryRemove(new KeyValuePair<string, SemaphoreSlim>(lockKey, gate));
            }
        }
    }
}
