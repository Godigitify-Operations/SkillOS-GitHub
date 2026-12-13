using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContests;

public sealed record GetInstituteContestsQuery(
    string? Status = null,
    string? Category = null,
    string? Cohort = null,
    string? Search = null,
    Guid? UniversityId = null,
    int Page = 1,
    int PageSize = 100,
    // "newest" (default): most recently created first. "startAt": soonest start first.
    string? Sort = null) : IRequest<ErrorOr<InstituteContestsPageDto>>;
