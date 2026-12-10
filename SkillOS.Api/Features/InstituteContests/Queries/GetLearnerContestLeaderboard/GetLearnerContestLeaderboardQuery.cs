using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContestLeaderboard;

public sealed record GetLearnerContestLeaderboardQuery(
    Guid? ContestId = null,
    string? Search = null,
    bool MineOnly = false,
    int Page = 1,
    int PageSize = 100) : IRequest<ErrorOr<LearnerLeaderboardPageDto>>;
