using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Shared;

namespace SkillOS.Api.Features.Auth.Commands.StartGitHubAuth;

public class StartGitHubAuthCommand : IRequest<ErrorOr<GitHubAuthUrlResponse>>
{
    public GitHubAuthMode Mode { get; set; } = GitHubAuthMode.SignIn;
}
