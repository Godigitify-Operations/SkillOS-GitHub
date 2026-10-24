using SkillOS.Api.Features.Users.DTOs;
using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Queries;

/// <summary>
/// Returns the authenticated caller's own profile. Takes no Id — the user is resolved from
/// UserContext, so a caller can never read another user's profile through this query.
/// </summary>
public class GetUserProfileQuery : IRequest<ErrorOr<UserResponse>>
{
}
