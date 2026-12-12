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
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Registration.Commands.RegisterLearner;
using SkillOS.Api.Features.Registration.Shared;

namespace SkillOS.Api.Features.Auth.Shared;

public enum ExternalAuthOutcome
{
    SignedIn = 1,
    RegistrationRequired = 2,
}

public class ExternalRegistrationDraft
{
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public Guid EmailVerificationToken { get; set; }
    public DateTime ExpiresAt { get; set; }
}

public class ExternalAuthResult
{
    public ExternalAuthOutcome Outcome { get; set; }
    public LoginResponse? Session { get; set; }
    public ExternalRegistrationDraft? Registration { get; set; }
}

public interface IExternalAuthCompletionService
{
    Task<ErrorOr<ExternalAuthResult>> CompleteAsync(
        ExternalAuthMode mode,
        string rawEmail,
        string? rawFullName,
        string providerName,
        CancellationToken cancellationToken);
}

public class ExternalAuthCompletionService : IExternalAuthCompletionService
{
    private readonly IUserRepository _users;
    private readonly IVerificationCodeRepository _codes;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<ExternalAuthCompletionService> _logger;
    private readonly AppConfiguration _configuration;
    private readonly VerificationOptions _verification;

    public ExternalAuthCompletionService(
        IUserRepository users,
        IVerificationCodeRepository codes,
        IStringLocalizer localizer,
        ILogger<ExternalAuthCompletionService> logger,
        AppConfiguration configuration)
    {
        _users = users;
        _codes = codes;
        _localizer = localizer;
        _logger = logger;
        _configuration = configuration;
        _verification = configuration.Verification;
    }

    public async Task<ErrorOr<ExternalAuthResult>> CompleteAsync(
        ExternalAuthMode mode,
        string rawEmail,
        string? rawFullName,
        string providerName,
        CancellationToken cancellationToken)
    {
        // Same normalization as registration, or this misses the account and offers a duplicate.
        var email = VerificationDestination.NormalizeEmail(rawEmail);

        if (mode == ExternalAuthMode.SignIn)
        {
            return await CompleteSignInAsync(email, rawFullName, providerName, cancellationToken);
        }

        // Register branch. Soft-deleted rows count (user_name is unique across all rows). An existing
        // account answers USER_002, not a silent sign-in.
        if (await AnyUserIncludingDeletedAsync(email, cancellationToken))
        {
            _logger.LogInformation(
                "{Provider} registration stopped: the address already belongs to an account.",
                providerName);

            return Error.Conflict(
                ErrorCodes.User.EmailAlreadyExists,
                _localizer[ErrorCodes.User.EmailAlreadyExists, email]);
        }

        return await DraftRegistrationAsync(email, rawFullName, providerName, cancellationToken);
    }

    private async Task<ErrorOr<ExternalAuthResult>> CompleteSignInAsync(
        string email,
        string? fullName,
        string providerName,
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
                _logger.LogWarning("{Provider} sign-in matched a soft-deleted account.", providerName);

                return Error.Unauthorized(
                    ErrorCodes.User.AccountInactive,
                    _localizer[ErrorCodes.User.AccountInactive]);
            }

            return await DraftRegistrationAsync(email, fullName, providerName, cancellationToken);
        }

        // A deactivated account can't sign in through external OAuth either.
        if (!user.IsActive)
        {
            _logger.LogWarning("{Provider} sign-in was refused for inactive account {UserId}.", providerName, user.Id);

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

        _logger.LogInformation("ExternalAuthCompletionService: signed in {UserId} through {Provider}.", user.Id, providerName);

        return new ExternalAuthResult
        {
            Outcome = ExternalAuthOutcome.SignedIn,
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
    private async Task<ErrorOr<ExternalAuthResult>> DraftRegistrationAsync(
        string email,
        string? fullName,
        string providerName,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var normalizedProvider = providerName.Trim().ToLowerInvariant();

        var proof = await _codes.Get()
            .Where(c => c.Channel == VerificationChannel.Email
                     && c.Purpose == VerificationPurpose.Registration
                     && c.Destination == email
                     && c.Provider == normalizedProvider
                     && c.VerifiedAt != null
                     && c.ConsumedAt == null
                     && c.ExpiresAt > now)
            .OrderByDescending(c => c.ExpiresAt)
            .FirstOrDefaultAsync(cancellationToken);

        _logger.LogInformation(
            "{Provider} verified an address with no account; a registration draft was issued (reused existing proof: {Reused}).",
            providerName,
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
                Provider = normalizedProvider,
                CodeHash = hash,
                CodeSalt = salt,

                VerifiedAt = now,

                // The proof window, the same one a successful verify gets.
                ExpiresAt = now.AddMinutes(_verification.VerifiedTokenMinutes),
                IsActive = true,
            };

            await _codes.AddAsync(proof, cancellationToken);
        }

        return new ExternalAuthResult
        {
            Outcome = ExternalAuthOutcome.RegistrationRequired,
            Registration = new ExternalRegistrationDraft
            {
                Email = email,
                FullName = fullName?.Trim() ?? string.Empty,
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
