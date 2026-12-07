using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Commands.ExtendInstituteContestDuration;

public sealed record ExtendInstituteContestDurationCommand(
    string Slug,
    int ExtraMinutes,
    Guid? ContestId = null) : IRequest<ErrorOr<InstituteContestDto>>;
