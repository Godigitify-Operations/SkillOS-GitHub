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
/// Mints one attempt: a signed state, and the Google URL carrying it.
///
/// ## Why the front end does not build this URL itself
///
/// The client id and redirect URI are not secrets, so a browser could assemble the same string —
/// and that is exactly the arrangement this avoids. Google compares the <c>redirect_uri</c> sent to
/// authorize against the one sent to the token endpoint and rejects a mismatch, so the two have to
/// agree; with the URL built in the browser they agree only for as long as nobody edits a constant
/// in a different repository. Building it here means one value, one deployment, one place to change
/// it — and the state can be signed, which a client-built URL could never be.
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
        // A fresh checkout has no Google client, and this is the honest answer for it: the button
        // exists, pressing it says the feature is not switched on here. The alternative — throwing
        // from BuildAuthorizationUrl — is a 500 for a configuration state that is entirely normal.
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
