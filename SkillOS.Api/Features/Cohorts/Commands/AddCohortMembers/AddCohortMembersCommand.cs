using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Commands.AddCohortMembers;

public class AddCohortMembersCommand : IRequest<ErrorOr<List<CohortMemberDto>>>
{
    public Guid CohortId { get; set; }
    public List<string> Emails { get; set; } = new();
    public CohortEnrollmentSource EnrollmentSource { get; set; } = CohortEnrollmentSource.AdminAdded;
}
