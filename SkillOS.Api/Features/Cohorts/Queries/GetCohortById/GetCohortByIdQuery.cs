using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortById;

public class GetCohortByIdQuery : IRequest<ErrorOr<CohortDetailDto>>
{
    public Guid Id { get; set; }
}
