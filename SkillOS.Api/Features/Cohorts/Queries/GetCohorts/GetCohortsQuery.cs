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
    public Guid? UniversityId { get; set; }
    public int? ProgrammeId { get; set; }
    public int? Semester { get; set; }
    public CohortStatus? Status { get; set; }
    public int? MinStudents { get; set; }
    public int? MaxStudents { get; set; }
    public int? MinMentors { get; set; }
    public int? MaxMentors { get; set; }
    public string? Mentor { get; set; }
    public string? Course { get; set; }
    /// <summary>Inclusive lower bound, as an instant: the start of the user's local "from" day.</summary>
    public DateTimeOffset? CreatedFrom { get; set; }
    /// <summary>Exclusive upper bound, as an instant: the start of the local day after "to".</summary>
    public DateTimeOffset? CreatedTo { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
