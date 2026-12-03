using ErrorOr;
using MediatR;
using SkillOS.Api.Features.SkillPassports.DTOs;

namespace SkillOS.Api.Features.SkillPassports.Commands.SyncPassportSkills;

public sealed record SyncPassportSkillsCommand(List<string> Skills) : IRequest<ErrorOr<SkillPassportResponse>>;
