using ErrorOr;
using MediatR;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Commands.UpdateCohortStatus;

public class UpdateCohortStatusCommand : IRequest<ErrorOr<Success>>
{
    public Guid Id { get; set; }
    public CohortStatus Status { get; set; }
}
