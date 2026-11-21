using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Auth.Queries.GetMe;

/// <summary>
/// Returns the authenticated caller's own profile. Takes no Id — the user is resolved from
/// UserContext, so a caller can never read another user's profile through this query.
/// </summary>
public class GetMeQuery : IRequest<ErrorOr<UserResponse>>
{
}
