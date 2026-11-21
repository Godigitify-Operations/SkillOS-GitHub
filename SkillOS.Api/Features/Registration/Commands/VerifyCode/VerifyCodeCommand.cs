using ErrorOr;
using SkillOS.Domain.Enum;
using MediatR;
using SkillOS.Api.Features.Registration.DTOs;

namespace SkillOS.Api.Features.Registration.Commands.VerifyCode;

public class VerifyCodeCommand : IRequest<ErrorOr<VerifyCodeResponse>>
{
    public VerificationChannel Channel { get; set; }

    public VerificationPurpose? Purpose { get; set; }

    /// <summary>Must be the address the code was sent to.</summary>
    public string Destination { get; set; } = string.Empty;

    public string Code { get; set; } = string.Empty;
}
