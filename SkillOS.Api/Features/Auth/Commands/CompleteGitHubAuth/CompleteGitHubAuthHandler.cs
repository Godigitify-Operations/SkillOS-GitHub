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

namespace SkillOS.Api.Features.Auth.Commands.CompleteGitHubAuth;

public class CompleteGitHubAuthHandler
    : IRequestHandler<CompleteGitHubAuthCommand, ErrorOr<GitHubAuthResultResponse>>
{
    private readonly IGitHubIdentityClient _github;
    private readonly IUserRepository _users;
    private readonly IVerificationCodeRepository _codes;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<CompleteGitHubAuthHandler> _logger;
    private readonly AppConfiguration _configuration;
    private readonly VerificationOptions _verification;

    public CompleteGitHubAuthHandler(
        IGitHubIdentityClient github,
        IUserRepository users,
        IVerificationCodeRepository codes,
        IStringLocalizer localizer,
        ILogger<CompleteGitHubAuthHandler> logger,
        AppConfiguration configuration)
    {
        _github = github;
        _users = users;
        _codes = codes;
        _localizer = localizer;
        _logger = logger;
        _configuration = configuration;
        _verification = configuration.Verification;
    }

    public async Task<ErrorOr<GitHubAuthResultResponse>> Handle(
        CompleteGitHubAuthCommand request,
        CancellationToken cancellationToken)
    {
        var mode = GitHubOAuthState.Validate(request.State, _configuration);
        if (mode is null)
        {
            _logger.LogWarning("A GitHub callback arrived with a state that did not verify.");

            return Error.Validation(
                ErrorCodes.ExternalAuth.GitHubInvalidState,
                _localizer[ErrorCodes.ExternalAuth.GitHubInvalidState]);
        }

        var identity = await _github.ExchangeCodeAsync(request.Code, cancellationToken);
        if (identity is null)
        {
            return Error.Validation(
                ErrorCodes.ExternalAuth.GitHubExchangeFailed,
                _localizer[ErrorCodes.ExternalAuth.GitHubExchangeFailed]);
        }

        if (!identity.EmailVerified)
        {
            _logger.LogWarning("A GitHub account completed the flow with an unverified email address.");

            return Error.Validation(
                ErrorCodes.ExternalAuth.GitHubEmailNotVerified,
                _localizer[ErrorCodes.ExternalAuth.GitHubEmailNotVerified]);
        }

        var email = VerificationDestination.NormalizeEmail(identity.Email);

        if (mode == GitHubAuthMode.SignIn)
        {
            return await CompleteSignInAsync(email, identity, cancellationToken);
        }

        if (await AnyUserIncludingDeletedAsync(email, cancellationToken))
        {
            _logger.LogInformation("GitHub registration stopped: the address already belongs to an account.");

            return Error.Conflict(
                ErrorCodes.User.EmailAlreadyExists,
                _localizer[ErrorCodes.User.EmailAlreadyExists, email]);
        }

        return await DraftRegistrationAsync(email, identity, cancellationToken);
    }

    private async Task<ErrorOr<GitHubAuthResultResponse>> CompleteSignInAsync(
        string email,
        GitHubIdentity identity,
        CancellationToken cancellationToken)
    {
        var user = await _users.FindFirstAsync(RegisterLearnerHandler.EmailTaken(email), cancellationToken);

        if (user is null)
        {
            if (await AnyUserIncludingDeletedAsync(email, cancellationToken))
            {
                _logger.LogWarning("GitHub sign-in matched a soft-deleted account.");

                return Error.Unauthorized(
                    ErrorCodes.User.AccountInactive,
                    _localizer[ErrorCodes.User.AccountInactive]);
            }

            return await DraftRegistrationAsync(email, identity, cancellationToken);
        }

        if (!user.IsActive)
        {
            _logger.LogWarning("GitHub sign-in was refused for inactive account {UserId}.", user.Id);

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

        _logger.LogInformation("CompleteGitHubAuthHandler: signed in {UserId} through GitHub.", user.Id);

        return new GitHubAuthResultResponse
        {
            Outcome = GitHubAuthOutcome.SignedIn,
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

    private async Task<ErrorOr<GitHubAuthResultResponse>> DraftRegistrationAsync(
        string email,
        GitHubIdentity identity,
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
            "CompleteGitHubAuthHandler: GitHub verified an address with no account; "
            + "a registration draft was issued (reused existing proof: {Reused}).",
            proof is not null);

        if (proof is null)
        {
            var (hash, salt) = PasswordHasher.HashPasswordWithSalt(
                Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)));

            proof = new VerificationCode
            {
                Id = Guid.NewGuid(),
                Channel = VerificationChannel.Email,
                Purpose = VerificationPurpose.Registration,
                Destination = email,
                CodeHash = hash,
                CodeSalt = salt,
                VerifiedAt = now,
                ExpiresAt = now.AddMinutes(_verification.VerifiedTokenMinutes),
                IsActive = true,
            };

            await _codes.AddAsync(proof, cancellationToken);
        }

        return new GitHubAuthResultResponse
        {
            Outcome = GitHubAuthOutcome.RegistrationRequired,
            Registration = new GitHubRegistrationDraft
            {
                Email = email,
                FullName = identity.FullName?.Trim() ?? string.Empty,
                EmailVerificationToken = proof.Id,
                ExpiresAt = proof.ExpiresAt,
            },
        };
    }

    private Task<bool> AnyUserIncludingDeletedAsync(string email, CancellationToken cancellationToken) =>
        _users.Get()
            .IgnoreQueryFilters([ApplicationDbContext.SoftDeleteQueryFilter])
            .AnyAsync(RegisterLearnerHandler.EmailTaken(email), cancellationToken);
}
