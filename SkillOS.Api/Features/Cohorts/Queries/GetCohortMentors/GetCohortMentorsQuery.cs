using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortMentors;

public class GetCohortMentorsQuery : IRequest<ErrorOr<CohortMentorsResponseDto>>
{
    public Guid CohortId { get; set; }
}
