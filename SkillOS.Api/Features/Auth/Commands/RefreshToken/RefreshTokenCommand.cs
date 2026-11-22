using System;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.RefreshToken;

public class RefreshTokenCommand : IRequest<ErrorOr<LoginResponse>>
{
    public string RefreshToken { get; set; } = string.Empty;
}
