using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohorts;

public class GetCohortsQuery : IRequest<ErrorOr<CohortListResponseDto>>
{
    public string? Search { get; set; }
    public string? Name { get; set; }
    public CohortType? CohortType { get; set; }
    public int? ProgrammeId { get; set; }
    public int? Semester { get; set; }
    public CohortStatus? Status { get; set; }
    public int? MinStudents { get; set; }
    public int? MaxStudents { get; set; }
    public string? Mentor { get; set; }
    public string? Course { get; set; }
    public DateTime? CreatedFrom { get; set; }
    public DateTime? CreatedTo { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
