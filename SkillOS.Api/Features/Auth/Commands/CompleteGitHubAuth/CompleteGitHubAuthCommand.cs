using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.CompleteGitHubAuth;

public class CompleteGitHubAuthCommand : IRequest<ErrorOr<GitHubAuthResultResponse>>
{
    public string Code { get; set; } = string.Empty;

    public string State { get; set; } = string.Empty;
}
