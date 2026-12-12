using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContestBySlug;

public sealed record GetLearnerContestBySlugQuery(string Slug)
    : IRequest<ErrorOr<LearnerContestDetailDto>>;
