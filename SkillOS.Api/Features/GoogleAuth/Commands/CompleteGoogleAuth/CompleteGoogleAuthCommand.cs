using ErrorOr;
using SkillOS.Api.Features.GoogleAuth.DTOs;
using MediatR;

namespace SkillOS.Api.Features.GoogleAuth.Commands.CompleteGoogleAuth;

/// <summary>
/// The two strings Google put on the callback URL.
///
/// **There is no <c>Mode</c> field, and that is the point.** Which branch this takes — sign an
/// existing account in, or refuse it as a duplicate — is read out of the signed <see cref="State"/>
/// rather than taken from the body. A mode the caller could send is a mode the caller could change
/// after seeing the outcome they wanted.
/// </summary>
public class CompleteGoogleAuthCommand : IRequest<ErrorOr<GoogleAuthResultResponse>>
{
    /// <summary>
    /// Google's single-use authorization code. Spent by the token exchange, so a replayed callback
    /// fails at Google rather than needing a check of its own.
    /// </summary>
    public string Code { get; set; } = string.Empty;

    /// <summary>
    /// The state this API minted at the start of the flow, back unchanged. Carries the mode, and is
    /// refused if it was tampered with, was not minted here, or is more than fifteen minutes old.
    /// </summary>
    public string State { get; set; } = string.Empty;
}
