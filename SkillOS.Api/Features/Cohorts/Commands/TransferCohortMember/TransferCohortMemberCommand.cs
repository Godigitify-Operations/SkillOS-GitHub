using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;

namespace SkillOS.Api.Features.Cohorts.Commands.TransferCohortMember;

public class TransferCohortMemberCommand : IRequest<ErrorOr<CohortMemberDto>>
{
    public Guid CohortId { get; set; }
    public Guid MemberId { get; set; }
    public Guid TargetCohortId { get; set; }
    public string? Reason { get; set; }
}
