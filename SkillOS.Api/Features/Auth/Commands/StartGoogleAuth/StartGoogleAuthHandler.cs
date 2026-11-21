using ErrorOr;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.ExternalAuth.Interfaces;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Shared;

namespace SkillOS.Api.Features.Auth.Commands.StartGoogleAuth;

/// <summary>
/// Mints a signed state and the Google URL carrying it. Built here, not in the browser, so
/// redirect_uri matches the token exchange.
/// </summary>
public class StartGoogleAuthHandler
    : IRequestHandler<StartGoogleAuthCommand, ErrorOr<GoogleAuthUrlResponse>>
{
    private readonly IGoogleIdentityClient _google;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<StartGoogleAuthHandler> _logger;
    private readonly AppConfiguration _configuration;

    public StartGoogleAuthHandler(
        IGoogleIdentityClient google,
        IStringLocalizer localizer,
        ILogger<StartGoogleAuthHandler> logger,
        AppConfiguration configuration)
    {
        _google = google;
        _localizer = localizer;
        _logger = logger;
        _configuration = configuration;
    }

    public Task<ErrorOr<GoogleAuthUrlResponse>> Handle(
        StartGoogleAuthCommand request,
        CancellationToken cancellationToken)
    {
        // No Google client configured: answer EXT_001 rather than 500.
        if (!_google.IsConfigured)
        {
            _logger.LogWarning("Google sign-in was requested but Authentication:Google is not configured.");

            return Task.FromResult<ErrorOr<GoogleAuthUrlResponse>>(
                Error.Validation(
                    ErrorCodes.ExternalAuth.NotConfigured,
                    _localizer[ErrorCodes.ExternalAuth.NotConfigured]));
        }

        var state = GoogleOAuthState.Issue(request.Mode, _configuration);

        return Task.FromResult<ErrorOr<GoogleAuthUrlResponse>>(new GoogleAuthUrlResponse
        {
            AuthorizationUrl = _google.BuildAuthorizationUrl(state),
            State = state,
        });
    }
}
