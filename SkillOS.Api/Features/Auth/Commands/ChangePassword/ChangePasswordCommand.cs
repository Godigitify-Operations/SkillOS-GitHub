using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Auth.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.ChangePassword;

public sealed record ChangePasswordCommand(
    string CurrentPassword,
    string NewPassword,
    bool SignOutOtherDevices = true) : IRequest<ErrorOr<LoginResponse>>;
