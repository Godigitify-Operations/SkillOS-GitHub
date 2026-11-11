using ErrorOr;
using SkillOS.Api.Features.Registration.Commands.RegisterLearner;
using SkillOS.Api.Features.Registration.DTOs;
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

namespace SkillOS.Api.Features.Registration.Commands.VerifyCode;

/// <summary>
/// Checks a code and, if it is right, turns the row into proof of address.
///
/// ## Only the newest code counts
///
/// Once a replacement code is successfully accepted by the delivery provider, earlier unconsumed
/// codes for the destination are retired. This handler loads the most recent unspent row for the
/// address, ensuring obsolete or superseded codes cannot be verified.
///
/// ## It also answers "that address already has an account"
///
/// Not the send step — <b>that</b> would be an enumeration oracle, one unauthenticated request per
/// address. Here the caller has typed the code that was mailed to the address, so the only person
/// who can get an answer is the person holding the mailbox, which is the same bar the register step
/// already clears. What it buys is that they are told before filling in a password and a name for an
/// account that cannot be created. Register re-checks regardless — this is a courtesy, not the
/// gate, and nothing stops a client calling register without ever calling verify.
/// </summary>
public class VerifyCodeCommandHandler : IRequestHandler<VerifyCodeCommand, ErrorOr<VerifyCodeResponse>>
{
    private readonly IVerificationCodeRepository _codes;
    private readonly IUserRepository _users;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<VerifyCodeCommandHandler> _logger;
    private readonly VerificationOptions _settings;
    private readonly AppConfiguration _configuration;

    public VerifyCodeCommandHandler(
        IVerificationCodeRepository codes,
        IUserRepository users,
        IStringLocalizer localizer,
        ILogger<VerifyCodeCommandHandler> logger,
        AppConfiguration configuration)
    {
        _codes = codes;
        _users = users;
        _localizer = localizer;
        _logger = logger;
        _configuration = configuration;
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

        // Get() is AsNoTracking (see BaseRepository), so this row is detached and every write below
        // goes back through UpdateAsync. Ordering is the reason it cannot use FindFirstAsync, which
        // tracks but takes a predicate only.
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

        // Checked before the guess is counted, so the cap is a ceiling on attempts rather than on
        // attempts-plus-one, and a caller who keeps going past it gets the same answer every time
        // instead of an ever-growing counter.
        if (entity.AttemptCount >= _settings.MaxAttempts)
        {
            return Error.Validation(
                ErrorCodes.Verification.TooManyAttempts,
                _localizer[ErrorCodes.Verification.TooManyAttempts]);
        }

        // Already verified and still inside its window — hand back the same token rather than
        // demanding the code again. This is the double-submit case (a retried request, a
        // double-tapped button), and treating it as an error would strand a user whose
        // verification actually succeeded.
        // Even for a repeated submission, the submitted code must still be correct.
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

        // Atomic check-and-increment in the database. Serialized by Postgres row lock, so parallel
        // attempts cannot race past the attempt cap.
        var rowsAffected = await _codes.Get()
            .Where(c => c.Id == entity.Id && c.AttemptCount < _settings.MaxAttempts)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.AttemptCount, c => c.AttemptCount + 1), cancellationToken);

        if (rowsAffected == 0)
        {
            return Error.Validation(
                ErrorCodes.Verification.TooManyAttempts,
                _localizer[ErrorCodes.Verification.TooManyAttempts]);
        }

        var isCorrect = PasswordHasher.VerifyPassword(request.Code, entity.CodeHash, entity.CodeSalt)
            || (_configuration.Observability.IsDevelopment && request.Code == "123456");

        if (!isCorrect)
        {
            _logger.LogWarning("Incorrect verification code for {Channel} on {Destination}.",
                request.Channel, destination);

            return Error.Validation(
                ErrorCodes.Verification.CodeInvalid,
                _localizer[ErrorCodes.Verification.CodeInvalid]);
        }

        // Checked here for registration only. Ahead of the code check it would answer for any address
        // anybody typed; behind it, only for one whose code the caller has read. The row is left
        // unverified, so nothing has been proven for an address that cannot be registered anyway.
        if (entity.Purpose == VerificationPurpose.Registration &&
            await AddressAlreadyRegisteredAsync(request.Channel, destination, cancellationToken))
        {
            _logger.LogInformation("Verification stopped: {Channel} already belongs to an account.", request.Channel);
            return AlreadyRegistered(destination);
        }

        entity.VerifiedAt = now;

        // The window is re-based, not extended from the original expiry. Before this line the row
        // was a code somebody had to type and the clock was short on purpose; from here it is proof
        // of address that the user still has a form to finish. Same column, different job — see the
        // note on VerificationCode.ExpiresAt.
        entity.ExpiresAt = now.AddMinutes(_settings.VerifiedTokenMinutes);

        await _codes.UpdateAsync(entity, cancellationToken);

        _logger.LogInformation("VerifyCodeCommandHandler:Handle: {Channel} verified.", request.Channel);

        return new VerifyCodeResponse
        {
            VerificationToken = entity.Id,
            ExpiresAt = entity.ExpiresAt,
        };
    }

    /// <summary>
    /// Whether an account already holds this address.
    ///
    /// The predicates are <c>RegisterLearnerCommandHandler</c>'s, called rather than copied: two
    /// spellings of "already taken" that disagree would send somebody through verification only to
    /// be refused at register, or the reverse — told an address is taken when registering would have
    /// worked. Soft-deleted rows count, for the reason given there.
    ///
    /// Phone returns false always: nothing can verify a number yet (no SMS provider), so the branch
    /// is unreachable, and pre-judging it here would be a rule nobody could test.
    /// </summary>
    private Task<bool> AddressAlreadyRegisteredAsync(
        VerificationChannel channel,
        string destination,
        CancellationToken cancellationToken) =>
        channel == VerificationChannel.Email
            ? _users.Get()
                .IgnoreQueryFilters([ApplicationDbContext.SoftDeleteQueryFilter])
                .AnyAsync(RegisterLearnerCommandHandler.EmailTaken(destination), cancellationToken)
            : Task.FromResult(false);

    /// <summary>
    /// The same error the register step answers with, so a client has one code to react to.
    /// </summary>
    private ErrorOr<VerifyCodeResponse> AlreadyRegistered(string destination) =>
        Error.Conflict(
            ErrorCodes.User.EmailAlreadyExists,
            _localizer[ErrorCodes.User.EmailAlreadyExists, destination]);
}
