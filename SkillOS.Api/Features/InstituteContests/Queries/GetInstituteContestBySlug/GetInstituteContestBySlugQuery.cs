using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContestBySlug;

public sealed record GetInstituteContestBySlugQuery(string Slug, Guid? ContestId = null)
    : IRequest<ErrorOr<InstituteContestDto>>;
