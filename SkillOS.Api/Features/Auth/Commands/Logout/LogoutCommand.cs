using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Auth.Commands.Logout;

public class LogoutCommand : IRequest<ErrorOr<bool>>
{
}
