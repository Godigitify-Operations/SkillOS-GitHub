using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;
using SkillOS.Api.Features.Auth.Shared;

namespace SkillOS.Api.Features.Auth.Commands.StartGoogleAuth;

/// <summary>A command, not a cacheable query: it mints the state credential.</summary>
public class StartGoogleAuthCommand : IRequest<ErrorOr<GoogleAuthUrlResponse>>
{
    /// <summary>Sealed into the signed state.</summary>
    public GoogleAuthMode Mode { get; set; } = GoogleAuthMode.SignIn;
}
