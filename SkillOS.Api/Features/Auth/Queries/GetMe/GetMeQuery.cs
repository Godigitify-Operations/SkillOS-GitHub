using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Auth.Queries.GetMe;

/// <summary>No id: the caller comes from UserContext.</summary>
public class GetMeQuery : IRequest<ErrorOr<UserResponse>>
{
}
