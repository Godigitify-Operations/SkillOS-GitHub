using ErrorOr;
using MediatR;
using SkillOS.Api.Features.SkillPassports.DTOs;

namespace SkillOS.Api.Features.SkillPassports.Commands.UpdatePassportSettings;

public sealed record UpdatePassportSettingsCommand(
    string? PublicHandle,
    string? TitleBadge,
    bool? IsPublic) : IRequest<ErrorOr<SkillPassportResponse>>;
