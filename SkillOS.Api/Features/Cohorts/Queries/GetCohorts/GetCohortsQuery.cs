using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohorts;

public class GetCohortsQuery : IRequest<ErrorOr<CohortListResponseDto>>
{
    public string? Search { get; set; }
    public CohortType? CohortType { get; set; }
    public int? ProgrammeId { get; set; }
    public int? Semester { get; set; }
    public CohortStatus? Status { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
