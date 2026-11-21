using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Users.Queries.GetUserById;

public class GetUserByIdQuery : IRequest<ErrorOr<UserResponse>>
{
    public Guid Id { get; set; }
}
