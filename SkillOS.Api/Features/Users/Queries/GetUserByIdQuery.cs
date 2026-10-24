using SkillOS.Api.Features.Users.DTOs;
using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Queries;

public class GetUserByIdQuery : IRequest<ErrorOr<UserResponse>>
{
    public Guid Id { get; set; }
}
