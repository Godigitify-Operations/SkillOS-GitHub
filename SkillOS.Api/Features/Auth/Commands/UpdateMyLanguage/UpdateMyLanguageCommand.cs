using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.Auth.Commands.UpdateMyLanguage;

public sealed record UpdateMyLanguageCommand(string LanguageCode) : IRequest<ErrorOr<UserResponse>>;
