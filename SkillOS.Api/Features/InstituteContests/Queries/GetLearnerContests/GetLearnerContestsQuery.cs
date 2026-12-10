using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContests;

public sealed record GetLearnerContestsQuery(
    string? Status = null,
    string? Search = null,
    string? Skill = null,
    string? Difficulty = null,
    bool MineOnly = false,
    int Page = 1,
    int PageSize = 18) : IRequest<ErrorOr<LearnerContestsPageDto>>;
