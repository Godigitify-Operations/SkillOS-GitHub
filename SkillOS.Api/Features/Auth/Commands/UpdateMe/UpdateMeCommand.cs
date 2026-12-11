using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMe;

public sealed record UpdateMeCommand(
    string? FirstName,
    string? LastName,
    string? Phone,
    string? Location,
    string? State = null) : IRequest<ErrorOr<UserResponse>>;
