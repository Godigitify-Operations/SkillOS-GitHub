using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.CompleteGoogleAuth;

/// <summary>
/// The callback's code and state. No Mode field on purpose: the mode comes from the signed state, so
/// a caller can't switch branches after the fact.
/// </summary>
public class CompleteGoogleAuthCommand : IRequest<ErrorOr<GoogleAuthResultResponse>>
{
    public string Code { get; set; } = string.Empty;

    /// <summary>Refused if tampered with, not minted here, or older than fifteen minutes.</summary>
    public string State { get; set; } = string.Empty;
}
