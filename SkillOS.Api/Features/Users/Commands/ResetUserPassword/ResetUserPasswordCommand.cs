using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Users.Commands.ResetUserPassword;

public class ResetUserPasswordCommand : IRequest<ErrorOr<bool>>
{
    public Guid Id { get; set; }
    public string NewPassword { get; set; } = string.Empty;
}
