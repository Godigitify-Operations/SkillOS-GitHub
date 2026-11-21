using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Shared;

namespace SkillOS.Api.Features.Auth.Commands.StartGoogleAuth;

/// <summary>
/// "The user pressed Continue with Google — where do I send them?"
///
/// A command rather than a query even though it reads nothing: it MINTS something. The state it
/// returns is a credential the callback will check, and treating this as a cacheable GET is how a
/// browser or a CDN ends up handing two people the same one.
/// </summary>
public class StartGoogleAuthCommand : IRequest<ErrorOr<GoogleAuthUrlResponse>>
{
    /// <summary>
    /// Which screen the button was on. Sealed into the signed state, so the callback reads it from
    /// there rather than from a caller who could have changed their mind in between.
    /// </summary>
    public GoogleAuthMode Mode { get; set; } = GoogleAuthMode.SignIn;
}
