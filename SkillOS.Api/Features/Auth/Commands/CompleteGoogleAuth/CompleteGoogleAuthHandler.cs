using ErrorOr;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.ExternalAuth.Interfaces;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Shared;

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
    private readonly IExternalAuthCompletionService _completionService;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<CompleteGoogleAuthHandler> _logger;
    private readonly AppConfiguration _configuration;

    public CompleteGoogleAuthHandler(
        IGoogleIdentityClient google,
        IExternalAuthCompletionService completionService,
        IStringLocalizer localizer,
        ILogger<CompleteGoogleAuthHandler> logger,
        AppConfiguration configuration)
    {
        _google = google;
        _completionService = completionService;
        _localizer = localizer;
        _logger = logger;
        _configuration = configuration;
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

        var result = await _completionService.CompleteAsync(
            (ExternalAuthMode)mode.Value,
            identity.Email,
            identity.FullName,
            "Google",
            cancellationToken);

        if (result.IsError)
        {
            return result.Errors;
        }

        return new GoogleAuthResultResponse
        {
            Outcome = (GoogleAuthOutcome)result.Value.Outcome,
            Session = result.Value.Session,
            Registration = result.Value.Registration is null
                ? null
                : new GoogleRegistrationDraft
                {
                    Email = result.Value.Registration.Email,
                    FullName = result.Value.Registration.FullName,
                    EmailVerificationToken = result.Value.Registration.EmailVerificationToken,
                    ExpiresAt = result.Value.Registration.ExpiresAt,
                },
        };
    }
}
