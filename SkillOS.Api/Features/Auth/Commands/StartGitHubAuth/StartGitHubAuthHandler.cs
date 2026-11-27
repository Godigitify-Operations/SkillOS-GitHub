using ErrorOr;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.ExternalAuth.Interfaces;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Shared;

namespace SkillOS.Api.Features.Auth.Commands.StartGitHubAuth;

public class StartGitHubAuthHandler
    : IRequestHandler<StartGitHubAuthCommand, ErrorOr<GitHubAuthUrlResponse>>
{
    private readonly IGitHubIdentityClient _github;
    private readonly IStringLocalizer _localizer;
    private readonly ILogger<StartGitHubAuthHandler> _logger;
    private readonly AppConfiguration _configuration;

    public StartGitHubAuthHandler(
        IGitHubIdentityClient github,
        IStringLocalizer localizer,
        ILogger<StartGitHubAuthHandler> logger,
        AppConfiguration configuration)
    {
        _github = github;
        _localizer = localizer;
        _logger = logger;
        _configuration = configuration;
    }

    public Task<ErrorOr<GitHubAuthUrlResponse>> Handle(
        StartGitHubAuthCommand request,
        CancellationToken cancellationToken)
    {
        if (!_github.IsConfigured)
        {
            _logger.LogWarning("GitHub sign-in was requested but Authentication:GitHub is not configured.");

            return Task.FromResult<ErrorOr<GitHubAuthUrlResponse>>(
                Error.Validation(
                    ErrorCodes.ExternalAuth.GitHubNotConfigured,
                    _localizer[ErrorCodes.ExternalAuth.GitHubNotConfigured]));
        }

        var state = GitHubOAuthState.Issue(request.Mode, _configuration);
        var url = _github.BuildAuthorizationUrl(state);

        _logger.LogInformation(
            "StartGitHubAuthHandler: issued state for mode {Mode} (bytes: {Bytes}).",
            request.Mode, state.Length);

        return Task.FromResult<ErrorOr<GitHubAuthUrlResponse>>(
            new GitHubAuthUrlResponse
            {
                AuthorizationUrl = url,
                State = state,
            });
    }
}
