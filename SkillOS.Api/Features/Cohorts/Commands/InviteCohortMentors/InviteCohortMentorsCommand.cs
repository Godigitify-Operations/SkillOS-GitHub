using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Cohorts.DTOs;

namespace SkillOS.Api.Features.Cohorts.Commands.InviteCohortMentors;

public class InviteCohortMentorsCommand : IRequest<ErrorOr<List<MentorInvitationDto>>>
{
    public Guid CohortId { get; set; }
    public int? Semester { get; set; }
    public List<string> Emails { get; set; } = new();
}
