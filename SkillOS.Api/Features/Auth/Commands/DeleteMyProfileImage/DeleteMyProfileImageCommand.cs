using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.DeleteMyProfileImage;

public sealed record DeleteMyProfileImageCommand : IRequest<ErrorOr<UserResponse>>;
