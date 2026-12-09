using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Commands.UpdateInstituteContestStatus;

public sealed record UpdateInstituteContestStatusCommand(
    string Slug,
    string Status,
    Guid? ContestId = null) : IRequest<ErrorOr<InstituteContestDto>>;
