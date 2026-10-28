using System;
using SkillOS.Api.Features.Users.DTOs;
using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Commands.Login;

public class LoginCommand : IRequest<ErrorOr<LoginResponse>>
{
    public string? Email { get; set; }
    public string? UserName { get; set; }
    public string Password { get; set; } = string.Empty;

    public string LoginIdentifier => 
        !string.IsNullOrWhiteSpace(Email) ? Email.Trim() : (UserName?.Trim() ?? string.Empty);
}

