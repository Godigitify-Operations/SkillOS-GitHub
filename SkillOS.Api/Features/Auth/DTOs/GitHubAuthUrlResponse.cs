namespace SkillOS.Api.Features.Auth.DTOs;

public class GitHubAuthUrlResponse
{
    public string AuthorizationUrl { get; set; } = string.Empty;

    public string State { get; set; } = string.Empty;
}
