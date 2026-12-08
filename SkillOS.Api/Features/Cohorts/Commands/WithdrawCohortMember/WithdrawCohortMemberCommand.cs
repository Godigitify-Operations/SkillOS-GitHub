using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;

namespace SkillOS.Api.Features.Cohorts.Commands.WithdrawCohortMember;

public class WithdrawCohortMemberCommand : IRequest<ErrorOr<CohortMemberDto>>
{
    public Guid CohortId { get; set; }
    public Guid MemberId { get; set; }
    public string? Reason { get; set; }
}
