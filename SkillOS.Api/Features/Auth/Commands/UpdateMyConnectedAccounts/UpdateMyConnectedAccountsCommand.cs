using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMyConnectedAccounts;

public sealed record UpdateMyConnectedAccountsCommand(
    string? GitHubUrl,
    string? LinkedInUrl,
    string? PortfolioUrl) : IRequest<ErrorOr<UserResponse>>;
