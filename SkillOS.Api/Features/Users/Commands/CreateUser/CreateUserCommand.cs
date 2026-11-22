using System;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.Shared;

namespace SkillOS.Api.Features.Users.Commands.CreateUser;

public class CreateUserCommand : UserCommandBase, IRequest<ErrorOr<Guid>>
{
    public string Password { get; set; } = string.Empty;
}
