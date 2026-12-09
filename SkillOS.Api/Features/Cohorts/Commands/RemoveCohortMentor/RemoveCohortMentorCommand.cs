using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Cohorts.Commands.RemoveCohortMentor;

public class RemoveCohortMentorCommand : IRequest<ErrorOr<bool>>
{
    public Guid CohortId { get; set; }
    public Guid MentorId { get; set; }
}
