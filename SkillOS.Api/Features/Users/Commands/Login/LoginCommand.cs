using System;
using SkillOS.Api.Features.Users.DTOs;
using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Commands.Login;

public class LoginCommand : IRequest<ErrorOr<LoginResponse>>
{
    public string UserName { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}
