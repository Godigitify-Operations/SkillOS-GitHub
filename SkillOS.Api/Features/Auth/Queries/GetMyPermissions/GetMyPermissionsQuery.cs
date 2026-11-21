using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Queries.GetMyPermissions;

/// <summary>
/// Returns the authenticated caller's effective permissions. Takes no Id — the user is resolved
/// from UserContext, so a caller can never read another user's permissions through this query.
/// </summary>
public class GetMyPermissionsQuery : IRequest<ErrorOr<MyPermissionsResponse>>
{
}
