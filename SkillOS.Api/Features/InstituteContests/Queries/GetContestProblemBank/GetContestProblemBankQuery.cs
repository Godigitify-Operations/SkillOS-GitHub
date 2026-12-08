using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetContestProblemBank;

public sealed record GetContestProblemBankQuery(
    Guid? UniversityId = null,
    string? Search = null) : IRequest<ErrorOr<IReadOnlyList<ContestProblemBankItemDto>>>;
