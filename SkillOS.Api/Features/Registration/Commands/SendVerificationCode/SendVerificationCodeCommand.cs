using ErrorOr;
using SkillOS.Domain.Enum;
using MediatR;
using SkillOS.Api.Features.Registration.DTOs;

namespace SkillOS.Api.Features.Registration.Commands.SendVerificationCode;

/// <summary>
/// "Send a one-time code to this address." Anonymous — there is no account yet, which is the whole
/// reason this exists separately from anything under Features/Users.
/// </summary>
public class SendVerificationCodeCommand : IRequest<ErrorOr<SendVerificationCodeResponse>>
{
    public VerificationChannel Channel { get; set; }

    public VerificationPurpose Purpose { get; set; } = VerificationPurpose.Registration;

    /// <summary>The email address or mobile number, as typed. Normalized by the handler.</summary>
    public string Destination { get; set; } = string.Empty;
}
