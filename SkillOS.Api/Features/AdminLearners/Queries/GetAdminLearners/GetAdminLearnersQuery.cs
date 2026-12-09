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
    public DateTime? DateFrom { get; set; }
    public DateTime? DateTo { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
