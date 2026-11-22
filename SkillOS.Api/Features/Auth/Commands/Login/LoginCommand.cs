using System;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.Login;

public class LoginCommand : IRequest<ErrorOr<LoginResponse>>
{
    public string? Email { get; set; }
    public string? UserName { get; set; }
    public string Password { get; set; } = string.Empty;

    public string LoginIdentifier => 
        !string.IsNullOrWhiteSpace(Email) ? Email.Trim() : (UserName?.Trim() ?? string.Empty);
}

