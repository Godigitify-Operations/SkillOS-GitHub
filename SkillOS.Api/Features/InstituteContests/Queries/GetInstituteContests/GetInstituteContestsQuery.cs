using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContests;

public sealed record GetInstituteContestsQuery(
    string? Status = null,
    string? Category = null,
    string? Search = null) : IRequest<ErrorOr<IReadOnlyList<InstituteContestDto>>>;
