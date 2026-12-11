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
/// Creates a learner from verified addresses and signs them in. Not CreateUserHandler without its
/// attribute: that binds RoleIds from the body. The duplicated uniqueness and hashing code is
/// deliberate — see docs/registration.md.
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

        // Tracked: they are marked consumed in the same save as the account.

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

            // A supplied token that doesn't check out is rejected, not ignored.
            if (phoneProof is null)
            {
                return NotVerified(VerificationChannel.Phone);
            }
        }
        else if (_settings.RequirePhoneVerification)
        {
            return NotVerified(VerificationChannel.Phone);
        }

        // Only reached after the mailbox is proven, so these conflicts can't be used to enumerate
        // accounts. Both checks include soft-deleted rows — user_name is unique across all rows.

        // Pass normalized values; a raw one under-matches and allows a duplicate.

        if (await AnyUserAsync(EmailTaken(email), cancellationToken))
        {
            return Error.Conflict(ErrorCodes.User.EmailAlreadyExists, _localizer[ErrorCodes.User.EmailAlreadyExists, email]);
        }

        if (!string.IsNullOrWhiteSpace(phone) && await AnyUserAsync(PhoneTaken(phone), cancellationToken))
        {
            return Error.Conflict(ErrorCodes.User.PhoneAlreadyExists, _localizer[ErrorCodes.User.PhoneAlreadyExists, phone]);
        }

        // Only the seed creates this role: fail loudly rather than create an account with no role.
        if (!await _roles.ExistsAsync(r => r.Id == SystemRoles.Learner, cancellationToken))
        {
            _logger.LogError("The seeded Learner role {RoleId} is missing; registration cannot assign a role.",
                SystemRoles.Learner);

            return Error.Failure(ErrorCodes.System.InternalError, _localizer[ErrorCodes.System.InternalError]);
        }

        var (hash, salt) = PasswordHasher.HashPasswordWithSalt(request.Password);

        var refreshTokenExpiresAt = now.AddHours(_configuration.Jwt.RefreshTokenExpirationInHours);
        var tokenExpiresAt = now.AddMinutes(_configuration.Jwt.TokenExpirationMinutes);
        var refreshToken = JwtTokenGenerator.GenerateRefreshToken();

        var user = new User
        {
            Id = Guid.CreateVersion7(),
            // The email doubles as the username.
            UserName = email,
            Email = email,
            Phone = phone,
            PasswordHash = hash,
            PasswordSalt = salt,
            LanguageCode = LanguageCodes.English,
            SignUpProvider = string.IsNullOrWhiteSpace(request.SignUpProvider)
                ? "password"
                : request.SignUpProvider.Trim().ToLowerInvariant(),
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
        };

        // One transaction: if the insert fails, the proof token isn't consumed.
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
    /// Includes soft-deleted users: user_name is unique across every row, so a filtered check would
    /// report a deleted account's address as free and the insert would fail with a 500.
    /// </summary>
    private Task<bool> AnyUserAsync(Expression<Func<User, bool>> predicate, CancellationToken cancellationToken) =>
        _users.Get()
            .IgnoreQueryFilters([ApplicationDbContext.SoftDeleteQueryFilter])
            .AnyAsync(predicate, cancellationToken);

    /// <summary>
    /// Loads the row only if it proves this destination, channel and purpose and is verified, unspent
    /// and in its window — all in the query. Tracked (FindFirstAsync, not Get()) so ConsumedAt is saved
    /// with the account.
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

    /// <summary>One error for every way a proof fails, so the token space can't be mapped.</summary>
    private ErrorOr<LoginResponse> NotVerified(VerificationChannel channel) =>
        Error.Validation(
            ErrorCodes.Verification.NotVerified,
            _localizer[ErrorCodes.Verification.NotVerified, VerificationDestination.Describe(channel)]);

    /// <summary>
    /// Matches Email and UserName (user_name carries the unique index) case-insensitively, since an
    /// admin may have created a mixed-case address.
    /// </summary>
    public static Expression<Func<User, bool>> EmailTaken(string normalizedEmail) =>
        user => user.UserName.ToLower() == normalizedEmail
             || (user.Email != null && user.Email.ToLower() == normalizedEmail);

    /// <summary>
    /// Strips punctuation in SQL so admin-created numbers (not normalized on write) still match.
    /// </summary>
    public static Expression<Func<User, bool>> PhoneTaken(string normalizedPhone) =>
        user => user.Phone != null
             && user.Phone.Replace(" ", string.Empty)
                          .Replace("-", string.Empty)
                          .Replace("(", string.Empty)
                          .Replace(")", string.Empty)
                          .Replace(".", string.Empty) == normalizedPhone;
}
