using System.Linq.Expressions;
using ErrorOr;
using SkillOS.Api.Utilities;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.User;
using SkillOS.Persistance;
using SkillOS.Persistance.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Services.Configuration;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Registration.Shared;

namespace SkillOS.Api.Features.Registration.Commands.RegisterLearner;

/// <summary>
/// Creates a learner account from addresses that have already proven themselves.
///
/// ## Why this is not <c>CreateUserHandler</c> with the attribute removed
///
/// Three things differ, and each one is load-bearing:
///
/// 1. **The role is not the caller's to choose.** Admin create-user takes <c>RoleIds</c> from the
///    body, which is correct behind <c>[SkillOSAccess(ManageUsers, Add)]</c> and a privilege
///    escalation without it. Here the role is <c>SystemRoles.Learner</c>, decided in this file.
/// 2. **Both addresses must already be verified**, against tokens this handler re-checks rather
///    than trusts. An admin creating an account vouches for it; nobody vouches for a stranger.
/// 3. **It signs the new user in.** Admin create-user returns an id for a person who is not
///    present; registration returns tokens to the person who just filled in the form.
///
/// The ~15 lines it shares with admin create-user (uniqueness checks, PBKDF2) are duplicated on
/// purpose. A shared base that has to stay safe for both an authenticated admin path and an
/// anonymous public one is how <c>RoleIds</c> would find its way back in.
/// </summary>
public class RegisterLearnerHandler : IRequestHandler<RegisterLearnerCommand, ErrorOr<LoginResponse>>
{
    public const string CurrentTermsVersion = "v1.0";

    private readonly IUserRepository _users;
    private readonly IRoleRepository _roles;
    private readonly IVerificationCodeRepository _codes;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<RegisterLearnerHandler> _logger;
    private readonly AppConfiguration _configuration;
    private readonly VerificationOptions _settings;

    public RegisterLearnerHandler(
        IUserRepository users,
        IRoleRepository roles,
        IVerificationCodeRepository codes,
        IStringLocalizer localizer,
        ILogger<RegisterLearnerHandler> logger,
        AppConfiguration configuration)
    {
        _users = users;
        _roles = roles;
        _codes = codes;
        _localizer = localizer;
        _logger = logger;
        _configuration = configuration;
        _settings = configuration.Verification;
    }

    public async Task<ErrorOr<LoginResponse>> Handle(
        RegisterLearnerCommand request,
        CancellationToken cancellationToken)
    {
        var email = VerificationDestination.NormalizeEmail(request.Email);
        var phone = !string.IsNullOrWhiteSpace(request.Phone)
            ? VerificationDestination.NormalizePhone(request.Phone)
            : null;
        var now = DateTime.UtcNow;

        // ── Proof of address ─────────────────────────────────────────────────────────────────
        // Loaded tracked, because a successful registration marks them consumed in the same save
        // as the account itself.

        var emailProof = await LoadProofAsync(
            request.EmailVerificationToken, VerificationChannel.Email, email, now, cancellationToken);

        if (emailProof is null)
        {
            return NotVerified(VerificationChannel.Email);
        }

        VerificationCode? phoneProof = null;
        if (request.PhoneVerificationToken is not null)
        {
            if (string.IsNullOrWhiteSpace(phone))
            {
                return NotVerified(VerificationChannel.Phone);
            }

            phoneProof = await LoadProofAsync(
                request.PhoneVerificationToken.Value, VerificationChannel.Phone, phone, now, cancellationToken);

            // A token was supplied and does not check out. Rejected rather than ignored: silently
            // dropping a bad proof means the "optional" flag decides whether a forged token
            // matters, and a setting should not be the difference between checking and not.
            if (phoneProof is null)
            {
                return NotVerified(VerificationChannel.Phone);
            }
        }
        else if (_settings.RequirePhoneVerification)
        {
            return NotVerified(VerificationChannel.Phone);
        }

        // ── Uniqueness ───────────────────────────────────────────────────────────────────────
        // Reached only after the caller proved they hold the mailbox, which is what keeps these
        // conflicts from being an account-enumeration oracle the way they would be on the send step.
        //
        // Both checks IGNORE THE SOFT-DELETE FILTER, and that is the whole point of not using
        // _users.ExistsAsync here. A soft-deleted account is still a row: `user_name` is UNIQUE
        // across every row in the table, filter or no filter, so a filtered check answers "that
        // address is free", the insert below hits a 23505 unique violation, and the caller gets a
        // 500 where the honest answer was "an account already exists". The phone follows the same
        // rule for consistency — restoring a deleted account must not resurrect a duplicate.

        // Both predicates are at the bottom of this file — read the reasoning for each there. They
        // take the values normalized above, and passing a raw one silently under-matches, which
        // here means a duplicate account rather than an error.

        if (await AnyUserAsync(EmailTaken(email), cancellationToken))
        {
            return Error.Conflict(ErrorCodes.User.EmailAlreadyExists, _localizer[ErrorCodes.User.EmailAlreadyExists, email]);
        }

        if (!string.IsNullOrWhiteSpace(phone) && await AnyUserAsync(PhoneTaken(phone), cancellationToken))
        {
            return Error.Conflict(ErrorCodes.User.PhoneAlreadyExists, _localizer[ErrorCodes.User.PhoneAlreadyExists, phone]);
        }

        // The seed is the only thing that creates this role, so a database missing it is a broken
        // seed rather than a bad request — worth failing loudly instead of creating an account with
        // no role, which can reach nothing and looks to the user like a successful signup.
        if (!await _roles.ExistsAsync(r => r.Id == SystemRoles.Learner, cancellationToken))
        {
            _logger.LogError("The seeded Learner role {RoleId} is missing; registration cannot assign a role.",
                SystemRoles.Learner);

            return Error.Failure(ErrorCodes.System.InternalError, _localizer[ErrorCodes.System.InternalError]);
        }

        // ── The account ──────────────────────────────────────────────────────────────────────

        var (hash, salt) = PasswordHasher.HashPasswordWithSalt(request.Password);

        var refreshTokenExpiresAt = now.AddHours(_configuration.Jwt.RefreshTokenExpirationInHours);
        var tokenExpiresAt = now.AddMinutes(_configuration.Jwt.TokenExpirationMinutes);
        var refreshToken = JwtTokenGenerator.GenerateRefreshToken();

        var user = new User
        {
            Id = Guid.CreateVersion7(),
            // The email doubles as the username. The register form has no username field, and
            // asking for one is a field that exists only to be forgotten before the next sign-in.
            UserName = email,
            Email = email,
            Phone = phone,
            PasswordHash = hash,
            PasswordSalt = salt,
            LanguageCode = LanguageCodes.English,
            IsActive = true,
            RefreshToken = JwtTokenGenerator.HashRefreshToken(refreshToken),
            RefreshTokenExpiresAt = refreshTokenExpiresAt,
        };

        user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = SystemRoles.Learner });

        user.Learner = new Learner
        {
            Id = Guid.CreateVersion7(),
            UserId = user.Id,
            FirstName = request.FirstName?.Trim(),
            LastName = request.LastName?.Trim(),
            FullName = request.GetResolvedFullName(),
            TermsAcceptedAt = now,
            TermsVersion = CurrentTermsVersion,
            // Location is left null: registration does not ask for it. The column stays — onboarding
            // is where a learner says where they are, and that is an update to this row.
        };

        // Atomically consume proof token and create account in a single transaction.
        // If the account insert fails for any reason, the token consumption rolls back so the user is not stranded.
        await using var tx = await _users.BeginTransactionAsync(cancellationToken);

        var consumed = await _codes.Get()
            .Where(c => c.Id == emailProof.Id && c.ConsumedAt == null)
            .ExecuteUpdateAsync(s => s
                .SetProperty(c => c.ConsumedAt, now)
                .SetProperty(c => c.IsActive, false), cancellationToken);

        if (consumed == 0)
        {
            return NotVerified(VerificationChannel.Email);
        }

        if (phoneProof is not null)
        {
            await _codes.Get()
                .Where(c => c.Id == phoneProof.Id && c.ConsumedAt == null)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(c => c.ConsumedAt, now)
                    .SetProperty(c => c.IsActive, false), cancellationToken);
        }

        try
        {
            await _users.AddAsync(user, cancellationToken);
            await tx.CommitAsync(cancellationToken);
        }
        catch (DbUpdateException ex)
        {
            await tx.RollbackAsync(cancellationToken);
            var message = ex.InnerException?.Message ?? ex.Message;
            if (message.Contains("23505", StringComparison.OrdinalIgnoreCase) ||
                message.Contains("duplicate key", StringComparison.OrdinalIgnoreCase) ||
                message.Contains("unique", StringComparison.OrdinalIgnoreCase))
            {
                if (message.Contains("phone", StringComparison.OrdinalIgnoreCase))
                {
                    return Error.Conflict(ErrorCodes.User.PhoneAlreadyExists, _localizer[ErrorCodes.User.PhoneAlreadyExists, phone ?? string.Empty]);
                }

                return Error.Conflict(ErrorCodes.User.EmailAlreadyExists, _localizer[ErrorCodes.User.EmailAlreadyExists, email]);
            }

            throw;
        }

        _logger.LogInformation("RegisterLearnerHandler:Handle: Registered learner {UserId}", user.Id);

        return new LoginResponse
        {
            UserId = user.Id,
            Token = JwtTokenGenerator.GenerateToken(user),
            RefreshToken = refreshToken,
            TokenExpiresAt = tokenExpiresAt,
            RefreshTokenExpiresAt = refreshTokenExpiresAt,
        };
    }

    /// <summary>
    /// Asks whether any user matches — INCLUDING soft-deleted ones, which is the whole reason this
    /// is not <c>_users.ExistsAsync</c>.
    ///
    /// A soft-deleted account is still a row, and <c>user_name</c> is UNIQUE across every row: a
    /// Postgres unique index does not know about <c>is_deleted</c>. Filtered, this would report a
    /// deleted account's address as free, the insert would hit a 23505 violation, and the caller
    /// would get a 500 where the honest answer is "an account already exists". The phone follows the
    /// email for consistency — restoring a deleted account must not resurrect a duplicate.
    /// </summary>
    private Task<bool> AnyUserAsync(Expression<Func<User, bool>> predicate, CancellationToken cancellationToken) =>
        _users.Get()
            .IgnoreQueryFilters([ApplicationDbContext.SoftDeleteQueryFilter])
            .AnyAsync(predicate, cancellationToken);

    /// <summary>
    /// Loads a verification row only if it proves this exact destination, right now.
    ///
    /// Every clause is a way the token could be presented and mean nothing: issued for a different
    /// address, for a different channel, for a different flow, never actually verified, already
    /// spent on another account, or past its window. They are checked in the query rather than
    /// after the load, so there is no branch between "found it" and "it counts" for a later edit to
    /// fall through.
    ///
    /// <c>FindFirstAsync</c> and not <c>Get()</c>: Get is AsNoTracking (see BaseRepository), and a
    /// detached row would take the <c>ConsumedAt</c> write below silently nowhere. Tracked, the
    /// consume rides along on the same SaveChanges that inserts the account.
    /// </summary>
    private Task<VerificationCode?> LoadProofAsync(
        Guid token,
        VerificationChannel channel,
        string destination,
        DateTime now,
        CancellationToken cancellationToken) =>
        _codes.FindFirstAsync(
            c => c.Id == token
              && c.Channel == channel
              && c.Purpose == VerificationPurpose.Registration
              && c.Destination == destination
              && c.VerifiedAt != null
              && c.ConsumedAt == null
              && c.ExpiresAt > now,
            cancellationToken);

    /// <summary>
    /// One error for every way a proof can fail to hold up. Telling "expired" from "wrong address"
    /// from "not a real token" maps out the token space for anyone probing it, and none of the
    /// distinctions change what the user has to do: verify that field again.
    /// </summary>
    private ErrorOr<LoginResponse> NotVerified(VerificationChannel channel) =>
        Error.Validation(
            ErrorCodes.Verification.NotVerified,
            _localizer[ErrorCodes.Verification.NotVerified, VerificationDestination.Describe(channel)]);

    /// <summary>
    /// Matches the address against both columns it can occupy, case-insensitively.
    ///
    /// <c>UserName</c> as well as <c>Email</c> because registration stores the address in both, and
    /// <c>user_name</c> is the one carrying a UNIQUE index — an insert that gets past this check
    /// fails in the database instead. Case-insensitively for the same reason login is: an
    /// administrator could have created "Priya@Example.com" through <c>POST /api/users</c>, and an
    /// exact match would let this create a second account for the same mailbox.
    /// </summary>
    public static Expression<Func<User, bool>> EmailTaken(string normalizedEmail) =>
        user => user.UserName.ToLower() == normalizedEmail
             || (user.Email != null && user.Email.ToLower() == normalizedEmail);

    /// <summary>
    /// Matches the number however it was punctuated when it was stored.
    ///
    /// Registration normalizes on the way in, so two registrations of one number always collide.
    /// <c>POST /api/users</c> does not — an administrator's <c>+91 98765 43210</c> would sit next to
    /// a registration's <c>+919876543210</c> as two accounts for one person, with nothing ever
    /// saying so. Hence the same strip, done in SQL.
    ///
    /// The characters match <c>NormalizePhone</c>'s <c>[\s\-().]</c> as far as they usefully can:
    /// <c>\s</c> is any whitespace, and this covers the space anybody actually types. A tab inside a
    /// phone number is not worth five more <c>replace()</c> calls on a scan of the users table.
    /// </summary>
    public static Expression<Func<User, bool>> PhoneTaken(string normalizedPhone) =>
        user => user.Phone != null
             && user.Phone.Replace(" ", string.Empty)
                          .Replace("-", string.Empty)
                          .Replace("(", string.Empty)
                          .Replace(")", string.Empty)
                          .Replace(".", string.Empty) == normalizedPhone;
}
