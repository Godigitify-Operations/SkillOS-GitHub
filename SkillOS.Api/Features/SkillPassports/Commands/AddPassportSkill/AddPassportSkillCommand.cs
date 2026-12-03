using ErrorOr;
using MediatR;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.SkillPassports.Commands.AddPassportSkill;

public sealed record AddPassportSkillCommand(SkillCategory Category, string SkillName)
    : IRequest<ErrorOr<SkillPassportSkillItemDto>>;
