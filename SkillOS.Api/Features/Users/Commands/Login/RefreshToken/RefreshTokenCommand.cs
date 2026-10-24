using System;
using SkillOS.Api.Features.Users.DTOs;
using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Commands.Login.RefreshToken;

public class RefreshTokenCommand : IRequest<ErrorOr<LoginResponse>>
{
    public string RefreshToken { get; set; } = string.Empty;
}
