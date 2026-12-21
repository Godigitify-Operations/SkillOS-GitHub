using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.AdminLearners.Commands.ResendAdminLearnerInvite;

public sealed record ResendAdminLearnerInviteCommand(Guid Id) : IRequest<ErrorOr<Success>>;
