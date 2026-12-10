using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Cohorts.Commands.DeleteCohort;

public record DeleteCohortCommand(Guid Id) : IRequest<ErrorOr<Success>>;
