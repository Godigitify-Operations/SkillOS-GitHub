using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Commands.CreateContestAnnouncement;

public sealed record CreateContestAnnouncementCommand(
    string Slug,
    string Message,
    Guid? ContestId = null) : IRequest<ErrorOr<ContestAnnouncementDto>>;
