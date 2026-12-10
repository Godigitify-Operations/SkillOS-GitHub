using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminLearners.DTOs;

namespace SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearners;

public class GetAdminLearnersQuery : IRequest<ErrorOr<AdminLearnersPagedResult>>
{
    public string? Search { get; set; }
    public string? Student { get; set; }
    public Guid? UniversityId { get; set; }
    public Guid? CohortId { get; set; }
    public string? BatchName { get; set; }
    public string? RollNumber { get; set; }
    public string? Status { get; set; }
    /// <summary>Inclusive lower bound, as an instant: the start of the user's local "from" day.</summary>
    public DateTimeOffset? DateFrom { get; set; }
    /// <summary>Exclusive upper bound, as an instant: the start of the local day after "to".</summary>
    public DateTimeOffset? DateTo { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
