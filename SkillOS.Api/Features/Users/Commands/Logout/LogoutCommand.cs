using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Commands.Logout;

public class LogoutCommand : IRequest<ErrorOr<bool>>
{
}
