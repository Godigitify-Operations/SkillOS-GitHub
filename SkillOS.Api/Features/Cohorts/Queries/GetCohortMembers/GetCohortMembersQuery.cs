using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortMembers;

public class GetCohortMembersQuery : IRequest<ErrorOr<List<CohortMemberDto>>>
{
    public Guid CohortId { get; set; }
    public CohortMemberStatus? Status { get; set; }
    public string? Search { get; set; }
}
