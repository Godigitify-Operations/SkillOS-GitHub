using ErrorOr;
using MediatR;
using Microsoft.AspNetCore.Http;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.UploadMyProfileImage;

public sealed record UploadMyProfileImageCommand(IFormFile? File) : IRequest<ErrorOr<UserResponse>>;
