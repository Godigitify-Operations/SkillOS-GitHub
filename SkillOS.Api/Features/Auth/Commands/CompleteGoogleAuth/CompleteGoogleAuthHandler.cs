using System.Security.Cryptography;
using ErrorOr;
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
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Shared;
using SkillOS.Api.Features.Registration.Commands.RegisterLearner;
using SkillOS.Api.Features.Registration.Shared;

namespace SkillOS.Api.Features.Auth.Commands.CompleteGoogleAuth;

/// <summary>
/// Exchanges a Google code for a session, or for a proof-of-address token the register form
/// spends. Google is trusted only for email_verified; no account is created here, and accounts are
/// matched by email (a changed Google address is a new identity).
/// </summary>
public class CompleteGoogleAuthHandler
    : IRequestHandler<CompleteGoogleAuthCommand, ErrorOr<GoogleAuthResultResponse>>
{
    private readonly IGoogleIdentityClient _google;
    private readonly IUserRepository _users;
    private readonly IVerificationCodeRepository _codes;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<CompleteGoogleAuthHandler> _logger;
    private readonly AppConfiguration _configuration;
    private readonly VerificationOptions _verification;

    public CompleteGoogleAuthHandler(
        IGoogleIdentityClient google,
        IUserRepository users,
        IVerificationCodeRepository codes,
        IStringLocalizer localizer,
        ILogger<CompleteGoogleAuthHandler> logger,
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
        // State before code: a code spent against a bad state can't be retried.
        var mode = GoogleOAuthState.Validate(request.State, _configuration);
        if (mode is null)
        {
            _logger.LogWarning("A Google callback arrived with a state that did not verify.");

            return Error.Validation(
                ErrorCodes.ExternalAuth.InvalidState,
                _localizer[ErrorCodes.ExternalAuth.InvalidState]);
        }

        // Null covers every exchange failure; each is logged where it happens.
        var identity = await _google.ExchangeCodeAsync(request.Code, cancellationToken);
        if (identity is null)
        {
            return Error.Validation(
                ErrorCodes.ExternalAuth.ExchangeFailed,
                _localizer[ErrorCodes.ExternalAuth.ExchangeFailed]);
        }

        // No email_verified, no skipping the six-digit code.
        if (!identity.EmailVerified)
        {
            _logger.LogWarning("A Google account completed the flow with an unverified email address.");

            return Error.Validation(
                ErrorCodes.ExternalAuth.EmailNotVerified,
                _localizer[ErrorCodes.ExternalAuth.EmailNotVerified]);
        }

        // Same normalization as registration, or this misses the account and offers a duplicate.
        var email = VerificationDestination.NormalizeEmail(identity.Email);

        if (mode == GoogleAuthMode.SignIn)
        {
            return await CompleteSignInAsync(email, identity, cancellationToken);
        }

        // Register branch. Soft-deleted rows count (user_name is unique across all rows). An existing
        // account answers USER_002, not a silent sign-in.
        if (await AnyUserIncludingDeletedAsync(email, cancellationToken))
        {
            _logger.LogInformation("Google registration stopped: the address already belongs to an account.");

            return Error.Conflict(
                ErrorCodes.User.EmailAlreadyExists,
                _localizer[ErrorCodes.User.EmailAlreadyExists, email]);
        }

        return await DraftRegistrationAsync(email, identity, cancellationToken);
    }

    private async Task<ErrorOr<GoogleAuthResultResponse>> CompleteSignInAsync(
        string email,
        GoogleIdentity identity,
        CancellationToken cancellationToken)
    {
        // Tracked: sign-in writes a rotated refresh token to this row.
        var user = await _users.FindFirstAsync(RegisterLearnerHandler.EmailTaken(email), cancellationToken);

        if (user is null)
        {
            // No account: return a registration draft so the web app can open a prefilled form — unless the
            // address belongs to a soft-deleted account, which is reported as inactive.
            if (await AnyUserIncludingDeletedAsync(email, cancellationToken))
            {
                _logger.LogWarning("Google sign-in matched a soft-deleted account.");

                return Error.Unauthorized(
                    ErrorCodes.User.AccountInactive,
                    _localizer[ErrorCodes.User.AccountInactive]);
            }

            return await DraftRegistrationAsync(email, identity, cancellationToken);
        }

        // A deactivated account can't sign in through Google either.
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

        _logger.LogInformation("CompleteGoogleAuthHandler: signed in {UserId} through Google.", user.Id);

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
    /// The proof-of-address token for registration, reusing a live one for this address so a form
    /// already holding a token isn't superseded.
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
            "CompleteGoogleAuthHandler: Google verified an address with no account; "
            + "a registration draft was issued (reused existing proof: {Reused}).",
            proof is not null);

        if (proof is null)
        {
            // The code columns are NOT NULL: fill them with the hash of discarded random bytes, so no verify
            // call can ever match this row.
            var (hash, salt) = PasswordHasher.HashPasswordWithSalt(
                Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)));

            proof = new VerificationCode
            {
                // v4, not CreateVersion7: it's a bearer token and v7 leaks its issue time.
                Id = Guid.NewGuid(),
                Channel = VerificationChannel.Email,
                Purpose = VerificationPurpose.Registration,
                Destination = email,
                CodeHash = hash,
                CodeSalt = salt,

                VerifiedAt = now,

                // The proof window, the same one a successful verify gets.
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

    /// <summary>Any row with this address, soft-deleted included — as RegisterLearnerHandler does.</summary>
    private Task<bool> AnyUserIncludingDeletedAsync(string email, CancellationToken cancellationToken) =>
        _users.Get()
            .IgnoreQueryFilters([ApplicationDbContext.SoftDeleteQueryFilter])
            .AnyAsync(RegisterLearnerHandler.EmailTaken(email), cancellationToken);
}
