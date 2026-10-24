using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Commands.DeleteUser;

public class DeleteUserCommand : IRequest<ErrorOr<bool>>
{
    public Guid Id { get; set; }
}
