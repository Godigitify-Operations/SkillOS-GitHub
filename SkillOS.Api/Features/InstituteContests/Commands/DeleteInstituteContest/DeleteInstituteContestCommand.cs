using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.InstituteContests.Commands.DeleteInstituteContest;

public sealed record DeleteInstituteContestCommand(string Slug, Guid? ContestId = null) : IRequest<ErrorOr<Success>>;
