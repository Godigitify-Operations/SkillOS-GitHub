using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.AdminLearners.Commands.RemoveAdminLearner;

public sealed record RemoveAdminLearnerCommand(Guid Id) : IRequest<ErrorOr<Success>>;
