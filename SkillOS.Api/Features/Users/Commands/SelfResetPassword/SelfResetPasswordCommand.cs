using System;
using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Commands.SelfResetPassword;

/// <summary>
/// Self-service password reset request from an unauthenticated user who proved ownership
/// of their registered email address using a verification code or token.
/// </summary>
public class SelfResetPasswordCommand : IRequest<ErrorOr<bool>>
{
    public string Email { get; set; } = string.Empty;

    public string? Code { get; set; }

    public Guid? VerificationToken { get; set; }

    public string NewPassword { get; set; } = string.Empty;
}
