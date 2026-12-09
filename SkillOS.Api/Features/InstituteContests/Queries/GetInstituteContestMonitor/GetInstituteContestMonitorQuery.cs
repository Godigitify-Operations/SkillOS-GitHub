using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContestMonitor;

public sealed record GetInstituteContestMonitorQuery(string Slug, Guid? ContestId = null) : IRequest<ErrorOr<ContestMonitorDto>>;
