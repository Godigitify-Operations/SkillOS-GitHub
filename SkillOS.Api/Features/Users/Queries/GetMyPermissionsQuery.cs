using SkillOS.Api.Features.Users.DTOs;
using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Queries;

/// <summary>
/// Returns the authenticated caller's effective permissions. Takes no Id — the user is resolved
/// from UserContext, so a caller can never read another user's permissions through this query.
/// </summary>
public class GetMyPermissionsQuery : IRequest<ErrorOr<MyPermissionsResponse>>
{
}
