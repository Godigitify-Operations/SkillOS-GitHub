using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortLookups;

public class GetCohortLookupsQuery : IRequest<ErrorOr<CohortLookupsDto>>
{
}
