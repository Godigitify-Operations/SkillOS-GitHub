using System;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.Shared;

namespace SkillOS.Api.Features.Users.Commands.UpdateUser;

public class UpdateUserCommand : UserCommandBase, IRequest<ErrorOr<bool>>
{
    public Guid Id { get; set; }
}
