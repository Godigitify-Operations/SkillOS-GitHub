using System;
using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Commands.UpdateUser;

public class UpdateUserCommand : UserCommandBase, IRequest<ErrorOr<bool>>
{
    public Guid Id { get; set; }
}
