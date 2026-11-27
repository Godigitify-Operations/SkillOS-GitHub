using SkillOS.Services.Configuration;
using SkillOS.Services.ExternalAuth.Interfaces;
using Microsoft.Extensions.Logging;
using Refit;

namespace SkillOS.Services.ExternalAuth.Implementations;

public class GitHubIdentityClient : IGitHubIdentityClient
{
    private const string AuthorizationEndpoint = "https://github.com/login/oauth/authorize";
    private const string Scope = "read:user user:email";

    private readonly IGitHubTokenApi _tokenApi;
    private readonly IGitHubUserApi _userApi;
    private readonly ILogger<GitHubIdentityClient> _logger;
    private readonly GitHubAuthSettings _settings;

    public GitHubIdentityClient(
        AppConfiguration configuration,
        IGitHubTokenApi tokenApi,
        IGitHubUserApi userApi,
        ILogger<GitHubIdentityClient> logger)
    {
        _tokenApi = tokenApi;
        _userApi = userApi;
        _logger = logger;
        _settings = configuration.GitHub;
    }

    public bool IsConfigured => _settings.IsConfigured;

    public string BuildAuthorizationUrl(string state)
    {
        if (!IsConfigured)
        {
            throw new InvalidOperationException(
                "Authentication:GitHub is not configured. Callers must check IsConfigured first.");
        }

        var query = new Dictionary<string, string?>
        {
            ["client_id"] = _settings.ClientId,
            ["redirect_uri"] = _settings.RedirectUri,
            ["scope"] = Scope,
            ["state"] = state,
        };

        var pairs = query
            .Where(pair => !string.IsNullOrEmpty(pair.Value))
            .Select(pair => $"{Uri.EscapeDataString(pair.Key)}={Uri.EscapeDataString(pair.Value!)}");

        return $"{AuthorizationEndpoint}?{string.Join('&', pairs)}";
    }

    public async Task<GitHubIdentity?> ExchangeCodeAsync(
        string code,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            _logger.LogWarning("A GitHub code exchange was attempted with Authentication:GitHub unconfigured.");
            return null;
        }

        var tokenRequest = new GitHubTokenRequest
        {
            Code = code,
            ClientId = _settings.ClientId!,
            ClientSecret = _settings.ClientSecret!,
            RedirectUri = _settings.RedirectUri!,
        };

        IApiResponse<GitHubTokenResponse> tokenResponse;
        try
        {
            tokenResponse = await _tokenApi.ExchangeCodeAsync(tokenRequest, cancellationToken);
        }
        catch (Exception ex) when (ex is HttpRequestException or ApiRequestException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            _logger.LogError(ex, "The GitHub token endpoint could not be reached.");
            return null;
        }

        using (tokenResponse)
        {
            if (!tokenResponse.IsSuccessfulWithContent || string.IsNullOrWhiteSpace(tokenResponse.Content.AccessToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                _logger.LogWarning(
                    "The GitHub token exchange failed: {Status} {Error} {Detail}",
                    (int?)tokenResponse.StatusCode,
                    tokenResponse.Content?.Error,
                    tokenResponse.Content?.ErrorDescription ?? (tokenResponse.Error as ApiException)?.Content);
                return null;
            }

            var accessToken = tokenResponse.Content.AccessToken;

            IApiResponse<GitHubUserProfile> userResponse;
            try
            {
                userResponse = await _userApi.GetUserAsync(accessToken, cancellationToken);
            }
            catch (Exception ex) when (ex is HttpRequestException or ApiRequestException)
            {
                cancellationToken.ThrowIfCancellationRequested();
                _logger.LogError(ex, "The GitHub user profile endpoint could not be reached.");
                return null;
            }

            using (userResponse)
            {
                if (!userResponse.IsSuccessfulWithContent)
                {
                    cancellationToken.ThrowIfCancellationRequested();
                    _logger.LogWarning("Failed to fetch GitHub user profile: {Status}", (int?)userResponse.StatusCode);
                    return null;
                }

                var profile = userResponse.Content;

                // Retrieve user emails to find the primary verified email
                string email = string.Empty;
                bool isEmailVerified = false;

                try
                {
                    using var emailsResponse = await _userApi.GetEmailsAsync(accessToken, cancellationToken);
                    if (emailsResponse.IsSuccessfulWithContent && emailsResponse.Content is { Count: > 0 } emails)
                    {
                        // Prefer a deliverable verified email (primary or secondary) over a GitHub privacy mask (*noreply.github.com)
                        static bool IsNotNoReply(GitHubUserEmail e) =>
                            !string.IsNullOrWhiteSpace(e.Email) && !e.Email.EndsWith("noreply.github.com", StringComparison.OrdinalIgnoreCase);

                        var realPrimary = emails.FirstOrDefault(e => e.Primary && e.Verified && IsNotNoReply(e));
                        var realAny = emails.FirstOrDefault(e => e.Verified && IsNotNoReply(e));
                        var fallback = emails.FirstOrDefault(e => e.Primary && e.Verified) ?? emails.FirstOrDefault(e => e.Verified);
                        var selected = realPrimary ?? realAny ?? fallback;

                        if (selected is not null && !string.IsNullOrWhiteSpace(selected.Email))
                        {
                            email = selected.Email.Trim();
                            isEmailVerified = true;
                        }
                    }
                }
                catch (Exception ex) when (ex is HttpRequestException or ApiRequestException)
                {
                    _logger.LogWarning(ex, "Could not fetch user emails from GitHub.");
                }

                // If no verified email was found from the emails endpoint, fall back to profile.Email if present (unverified)
                if (string.IsNullOrWhiteSpace(email) && !string.IsNullOrWhiteSpace(profile.Email))
                {
                    email = profile.Email.Trim();
                    isEmailVerified = false;
                }

                if (string.IsNullOrWhiteSpace(email) || !isEmailVerified)
                {
                    _logger.LogWarning("The GitHub account has no accessible verified email address.");
                    return new GitHubIdentity
                    {
                        Email = email,
                        EmailVerified = false,
                        FullName = profile.Name ?? profile.Login,
                        Username = profile.Login,
                    };
                }

                return new GitHubIdentity
                {
                    Email = email,
                    EmailVerified = true,
                    FullName = string.IsNullOrWhiteSpace(profile.Name) ? profile.Login : profile.Name.Trim(),
                    Username = profile.Login,
                };
            }
        }
    }
}
