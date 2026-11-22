using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Queries.GetMyPermissions;

/// <summary>No id: the caller comes from UserContext.</summary>
public class GetMyPermissionsQuery : IRequest<ErrorOr<MyPermissionsResponse>>
{
}
