using System.Security.Cryptography;
using ErrorOr;
using SkillOS.Api.Features.GoogleAuth.DTOs;
using SkillOS.Api.Features.Registration;
using SkillOS.Api.Features.Registration.Commands.RegisterLearner;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Utilities;
using SkillOS.Domain.Enum;
using SkillOS.Domain.User;
using SkillOS.Persistance;
using SkillOS.Persistance.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.ExternalAuth;
using SkillOS.Services.ExternalAuth.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;

namespace SkillOS.Api.Features.GoogleAuth.Commands.CompleteGoogleAuth;

/// <summary>
/// Turns an authorization code into either a session or a half-filled register form.
///
/// ## What Google is trusted for, and what it is not
///
/// Exactly one thing: that the person holding this browser reads mail at this address, and only
/// when Google says <c>email_verified</c>. That is the same fact the six-digit code establishes, and
/// it is why this flow may skip it. It is NOT trusted for anything about the account — the role is
/// still <c>SystemRoles.Learner</c>, chosen by the register handler, and permissions are still
/// resolved from the database per request.
///
/// ## Registration is not done here
///
/// The tempting shortcut is to create the account on the spot: the address is proven and the name
/// is in hand. It is not taken, because an account still needs a password and a mobile number that
/// Google cannot supply, and because a second place that inserts users is a second place for
/// <c>RoleIds</c> to creep back in — the reason <c>RegisterLearnerCommandHandler</c> exists apart
/// from admin create-user in the first place. So this mints the ordinary proof-of-address token and
/// hands it back; <c>POST /api/auth/register</c> stays the only thing that creates a learner, and it
/// needed no change to accept this.
///
/// ## Accounts are matched by email
///
/// There is no <c>google_subject</c> column and no link table. The address IS the identity in this
/// system — it is stored as the username, uniquely — so "does an account exist for this Google
/// user" is answerable with the same predicate the register step uses, called rather than copied
/// (<see cref="RegisterLearnerCommandHandler.EmailTaken"/>). The trade is real and worth stating:
/// somebody who changes the address on their Google account has, from here, a different identity.
/// Fixing that means storing <c>sub</c> and matching on it first, which is a migration and a
/// linking UI, not a line in this file.
/// </summary>
public class CompleteGoogleAuthCommandHandler
    : IRequestHandler<CompleteGoogleAuthCommand, ErrorOr<GoogleAuthResultResponse>>
{
    private readonly IGoogleIdentityClient _google;
    private readonly IUserRepository _users;
    private readonly IVerificationCodeRepository _codes;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<CompleteGoogleAuthCommandHandler> _logger;
    private readonly AppConfiguration _configuration;
    private readonly VerificationOptions _verification;

    public CompleteGoogleAuthCommandHandler(
        IGoogleIdentityClient google,
        IUserRepository users,
        IVerificationCodeRepository codes,
        IStringLocalizer localizer,
        ILogger<CompleteGoogleAuthCommandHandler> logger,
        AppConfiguration configuration)
    {
        _google = google;
        _users = users;
        _codes = codes;
        _localizer = localizer;
        _logger = logger;
        _configuration = configuration;
        _verification = configuration.Verification;
    }

    public async Task<ErrorOr<GoogleAuthResultResponse>> Handle(
        CompleteGoogleAuthCommand request,
        CancellationToken cancellationToken)
    {
        // Checked BEFORE the code is spent. State is the cheap check and the code is the expensive
        // one — and a code burned against a bad state is a code the user cannot retry with.
        var mode = GoogleOAuthState.Validate(request.State, _configuration);
        if (mode is null)
        {
            _logger.LogWarning("A Google callback arrived with a state that did not verify.");

            return Error.Validation(
                ErrorCodes.ExternalAuth.InvalidState,
                _localizer[ErrorCodes.ExternalAuth.InvalidState]);
        }

        // Null covers every way the exchange can fail — unconfigured, unreachable, refused by
        // Google, or a token that is not ours — and each of them is logged where it is known. The
        // caller's answer is the same one: start again.
        var identity = await _google.ExchangeCodeAsync(request.Code, cancellationToken);
        if (identity is null)
        {
            return Error.Validation(
                ErrorCodes.ExternalAuth.ExchangeFailed,
                _localizer[ErrorCodes.ExternalAuth.ExchangeFailed]);
        }

        // The whole basis for skipping the six-digit code. Without it Google is asserting an
        // address it has not itself confirmed, which is precisely what this flow is substituting
        // for — so it is refused rather than downgraded to "verify by email instead", because a
        // caller who wanted that can still use the ordinary form.
        if (!identity.EmailVerified)
        {
            _logger.LogWarning("A Google account completed the flow with an unverified email address.");

            return Error.Validation(
                ErrorCodes.ExternalAuth.EmailNotVerified,
                _localizer[ErrorCodes.ExternalAuth.EmailNotVerified]);
        }

        // Normalized with the same function every other step uses. A Google address that arrives
        // "Priya@Gmail.com" has to be the same string as the one registration stored, or this finds
        // no account and cheerfully offers to create a duplicate.
        var email = VerificationDestination.NormalizeEmail(identity.Email);

        if (mode == GoogleAuthMode.SignIn)
        {
            return await CompleteSignInAsync(email, identity, cancellationToken);
        }

        // The register branch. Soft-deleted rows count, exactly as they do in
        // RegisterLearnerCommandHandler — `user_name` is UNIQUE across every row regardless of the
        // filter, so an address that looks free here and is not would send the user through the
        // whole form to a 500 at the end.
        //
        // The conflict is USER_002, the same code the six-digit flow answers with at
        // POST /api/auth/verification/verify: the register screen already knows how to show it, on
        // the email field, with a "sign in instead" action. It is deliberately NOT a silent
        // sign-in — somebody on a create-account form who is instead dropped into an account they
        // had forgotten has no idea what happened to the form they were filling in.
        if (await AnyUserIncludingDeletedAsync(email, cancellationToken))
        {
            _logger.LogInformation("Google registration stopped: the address already belongs to an account.");

            return Error.Conflict(
                ErrorCodes.User.EmailAlreadyExists,
                _localizer[ErrorCodes.User.EmailAlreadyExists, email]);
        }

        return await DraftRegistrationAsync(email, identity, cancellationToken);
    }

    /// <summary>
    /// The /signin branch: sign the account in, or say there isn't one to sign in to.
    /// </summary>
    private async Task<ErrorOr<GoogleAuthResultResponse>> CompleteSignInAsync(
        string email,
        GoogleIdentity identity,
        CancellationToken cancellationToken)
    {
        // Tracked, because a successful sign-in writes a rotated refresh token onto this row.
        var user = await _users.FindFirstAsync(RegisterLearnerCommandHandler.EmailTaken(email), cancellationToken);

        if (user is null)
        {
            // Not an error. A first-time visitor who pressed the Google button on the sign-in screen
            // wanted an account; sending back the registration draft lets the web app carry them
            // straight to a prefilled form instead of a dead end that says "no account" and leaves
            // them to start again. The address is proven either way — that is what was just checked.
            //
            // Unless the address belongs to a SOFT-DELETED account, in which case there is nothing
            // to sign into and nothing that may be registered either. Reported as an inactive
            // account, which is what it is, rather than as "no account" — which would send the user
            // to a register form that is going to refuse them.
            if (await AnyUserIncludingDeletedAsync(email, cancellationToken))
            {
                _logger.LogWarning("Google sign-in matched a soft-deleted account.");

                return Error.Unauthorized(
                    ErrorCodes.User.AccountInactive,
                    _localizer[ErrorCodes.User.AccountInactive]);
            }

            return await DraftRegistrationAsync(email, identity, cancellationToken);
        }

        // Same rule as password sign-in — a deactivated account cannot be re-entered by changing
        // the door it is knocked on.
        if (!user.IsActive)
        {
            _logger.LogWarning("Google sign-in was refused for inactive account {UserId}.", user.Id);

            return Error.Unauthorized(
                ErrorCodes.User.AccountInactive,
                _localizer[ErrorCodes.User.AccountInactive]);
        }

        var now = DateTime.UtcNow;
        var tokenExpiresAt = now.AddMinutes(_configuration.Jwt.TokenExpirationMinutes);
        var refreshTokenExpiresAt = now.AddHours(_configuration.Jwt.RefreshTokenExpirationInHours);
        var refreshToken = JwtTokenGenerator.GenerateRefreshToken();

        user.RefreshToken = JwtTokenGenerator.HashRefreshToken(refreshToken);
        user.RefreshTokenExpiresAt = refreshTokenExpiresAt;
        await _users.UpdateAsync(user, cancellationToken);

        _logger.LogInformation("CompleteGoogleAuthCommandHandler: signed in {UserId} through Google.", user.Id);

        return new GoogleAuthResultResponse
        {
            Outcome = GoogleAuthOutcome.SignedIn,
            Session = new LoginResponse
            {
                UserId = user.Id,
                Token = JwtTokenGenerator.GenerateToken(user),
                RefreshToken = refreshToken,
                TokenExpiresAt = tokenExpiresAt,
                RefreshTokenExpiresAt = refreshTokenExpiresAt,
            },
        };
    }

    /// <summary>
    /// Produces the proof-of-address token the register call will spend, reusing a live one if this
    /// address already has it.
    ///
    /// Reuse matters more than it looks. A user who verified by email and then changed their mind
    /// and pressed Continue with Google, or who simply completed the flow twice, would otherwise
    /// collect a new row per attempt — and, worse, the token their form is holding would be
    /// superseded by one they never received. Any unspent, verified, unexpired row for this address
    /// already proves what this call would prove, so it is handed back instead.
    /// </summary>
    private async Task<ErrorOr<GoogleAuthResultResponse>> DraftRegistrationAsync(
        string email,
        GoogleIdentity identity,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;

        var proof = await _codes.Get()
            .Where(c => c.Channel == VerificationChannel.Email
                     && c.Purpose == VerificationPurpose.Registration
                     && c.Destination == email
                     && c.VerifiedAt != null
                     && c.ConsumedAt == null
                     && c.ExpiresAt > now)
            .OrderByDescending(c => c.ExpiresAt)
            .FirstOrDefaultAsync(cancellationToken);

        _logger.LogInformation(
            "CompleteGoogleAuthCommandHandler: Google verified an address with no account; "
            + "a registration draft was issued (reused existing proof: {Reused}).",
            proof is not null);

        if (proof is null)
        {
            // The code columns are NOT NULL and this row has no code anybody could type — Google
            // stood in for that step. They are filled with the hash of 32 random bytes that are
            // discarded on the next line, so the row is shaped like every other and there is no
            // value a verify call could ever match. Leaving them empty, or hashing a constant,
            // would make this row's "code" the one code that is the same for everybody.
            var (hash, salt) = PasswordHasher.HashPasswordWithSalt(
                Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)));

            proof = new VerificationCode
            {
                // v4, not CreateVersion7 — handed to the client as a bearer token, and v7 would
                // leak its issue time into it. Same reasoning as the six-digit flow's rows.
                Id = Guid.NewGuid(),
                Channel = VerificationChannel.Email,
                Purpose = VerificationPurpose.Registration,
                Destination = email,
                CodeHash = hash,
                CodeSalt = salt,

                // Verified on creation. Nothing else in the system does that, and nothing else has
                // grounds to: this row records that GOOGLE proved the address, a second before it
                // was written.
                VerifiedAt = now,

                // The proof window, not the code window — there was never a code to type, so the
                // short clock that protects one does not apply. Same value a successful verify
                // re-bases to, so a Google signup has exactly as long to finish the form as an
                // email one.
                ExpiresAt = now.AddMinutes(_verification.VerifiedTokenMinutes),
                IsActive = true,
            };

            await _codes.AddAsync(proof, cancellationToken);
        }

        return new GoogleAuthResultResponse
        {
            Outcome = GoogleAuthOutcome.RegistrationRequired,
            Registration = new GoogleRegistrationDraft
            {
                Email = email,
                FullName = identity.FullName?.Trim() ?? string.Empty,
                EmailVerificationToken = proof.Id,
                ExpiresAt = proof.ExpiresAt,
            },
        };
    }

    /// <summary>
    /// Whether ANY row holds this address, soft-deleted ones included — see the note on
    /// <c>RegisterLearnerCommandHandler.AnyUserAsync</c>, which this mirrors and for the same reason.
    /// </summary>
    private Task<bool> AnyUserIncludingDeletedAsync(string email, CancellationToken cancellationToken) =>
        _users.Get()
            .IgnoreQueryFilters([ApplicationDbContext.SoftDeleteQueryFilter])
            .AnyAsync(RegisterLearnerCommandHandler.EmailTaken(email), cancellationToken);
}
