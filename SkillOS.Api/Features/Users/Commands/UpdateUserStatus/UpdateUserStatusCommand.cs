using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Commands.UpdateUserStatus;

public class UpdateUserStatusCommand : IRequest<ErrorOr<bool>>
{
    public Guid Id { get; set; }
    public bool IsActive { get; set; }
}
