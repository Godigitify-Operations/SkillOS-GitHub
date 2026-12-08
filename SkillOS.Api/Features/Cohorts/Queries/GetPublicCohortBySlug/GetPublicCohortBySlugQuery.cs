using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;

namespace SkillOS.Api.Features.Cohorts.Queries.GetPublicCohortBySlug;

public class GetPublicCohortBySlugQuery : IRequest<ErrorOr<CohortDetailDto>>
{
    public string Slug { get; set; } = string.Empty;
}
