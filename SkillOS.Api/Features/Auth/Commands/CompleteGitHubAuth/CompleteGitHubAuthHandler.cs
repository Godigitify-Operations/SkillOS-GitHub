using ErrorOr;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.ExternalAuth.Interfaces;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Shared;

namespace SkillOS.Api.Features.Auth.Commands.CompleteGitHubAuth;

/// <summary>
/// Exchanges a GitHub code for a session, or for a proof-of-address token the register form
/// spends. GitHub is trusted only for verified emails; no account is created here, and accounts are
/// matched by email (a changed GitHub address is a new identity).
/// </summary>
public class CompleteGitHubAuthHandler
    : IRequestHandler<CompleteGitHubAuthCommand, ErrorOr<GitHubAuthResultResponse>>
{
    private readonly IGitHubIdentityClient _github;
    private readonly IExternalAuthCompletionService _completionService;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<CompleteGitHubAuthHandler> _logger;
    private readonly AppConfiguration _configuration;

    public CompleteGitHubAuthHandler(
        IGitHubIdentityClient github,
        IExternalAuthCompletionService completionService,
        IStringLocalizer localizer,
        ILogger<CompleteGitHubAuthHandler> logger,
        AppConfiguration configuration)
    {
        _github = github;
        _completionService = completionService;
        _localizer = localizer;
        _logger = logger;
        _configuration = configuration;
    }

    public async Task<ErrorOr<GitHubAuthResultResponse>> Handle(
        CompleteGitHubAuthCommand request,
        CancellationToken cancellationToken)
    {
        // State before code: a code spent against a bad state can't be retried.
        var mode = GitHubOAuthState.Validate(request.State, _configuration);
        if (mode is null)
        {
            _logger.LogWarning("A GitHub callback arrived with a state that did not verify.");

            return Error.Validation(
                ErrorCodes.ExternalAuth.GitHubInvalidState,
                _localizer[ErrorCodes.ExternalAuth.GitHubInvalidState]);
        }

        // Null covers every exchange failure; each is logged where it happens.
        var identity = await _github.ExchangeCodeAsync(request.Code, cancellationToken);
        if (identity is null)
        {
            return Error.Validation(
                ErrorCodes.ExternalAuth.GitHubExchangeFailed,
                _localizer[ErrorCodes.ExternalAuth.GitHubExchangeFailed]);
        }

        // No email_verified, no skipping the six-digit code.
        if (!identity.EmailVerified)
        {
            _logger.LogWarning("A GitHub account completed the flow with an unverified email address.");

            return Error.Validation(
                ErrorCodes.ExternalAuth.GitHubEmailNotVerified,
                _localizer[ErrorCodes.ExternalAuth.GitHubEmailNotVerified]);
        }

        var result = await _completionService.CompleteAsync(
            (ExternalAuthMode)mode.Value,
            identity.Email,
            identity.FullName,
            "GitHub",
            cancellationToken);

        if (result.IsError)
        {
            return result.Errors;
        }

        return new GitHubAuthResultResponse
        {
            Outcome = (GitHubAuthOutcome)result.Value.Outcome,
            Session = result.Value.Session,
            Registration = result.Value.Registration is null
                ? null
                : new GitHubRegistrationDraft
                {
                    Email = result.Value.Registration.Email,
                    FullName = result.Value.Registration.FullName,
                    EmailVerificationToken = result.Value.Registration.EmailVerificationToken,
                    ExpiresAt = result.Value.Registration.ExpiresAt,
                },
        };
    }
}
