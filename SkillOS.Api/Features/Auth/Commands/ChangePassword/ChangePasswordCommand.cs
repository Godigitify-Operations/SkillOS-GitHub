using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Auth.Commands.ChangePassword;

public sealed record ChangePasswordCommand(
    string CurrentPassword,
    string NewPassword,
    bool SignOutOtherDevices = true) : IRequest<ErrorOr<bool>>;
