using ErrorOr;
using SkillOS.Api.Features.Registration.DTOs;
using SkillOS.Domain.Enum;
using MediatR;

namespace SkillOS.Api.Features.Registration.Commands.VerifyCode;

public class VerifyCodeCommand : IRequest<ErrorOr<VerifyCodeResponse>>
{
    public VerificationChannel Channel { get; set; }

    public VerificationPurpose? Purpose { get; set; }

    /// <summary>Must be the same address the code was sent to — normalization makes that comparable.</summary>
    public string Destination { get; set; } = string.Empty;

    public string Code { get; set; } = string.Empty;
}
