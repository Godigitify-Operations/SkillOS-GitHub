using System;
using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Auth.Commands.ResetPassword;

public class ResetPasswordCommand : IRequest<ErrorOr<bool>>
{
    public string Email { get; set; } = string.Empty;

    public string? Code { get; set; }

    public Guid? VerificationToken { get; set; }

    public string NewPassword { get; set; } = string.Empty;
}
