using ErrorOr;
using SkillOS.Domain.Enum;
using MediatR;
using SkillOS.Api.Features.Registration.DTOs;

namespace SkillOS.Api.Features.Registration.Commands.SendVerificationCode;

public class SendVerificationCodeCommand : IRequest<ErrorOr<SendVerificationCodeResponse>>
{
    public VerificationChannel Channel { get; set; }

    public VerificationPurpose Purpose { get; set; } = VerificationPurpose.Registration;

    /// <summary>Email or mobile number as typed; the handler normalizes it.</summary>
    public string Destination { get; set; } = string.Empty;
}
