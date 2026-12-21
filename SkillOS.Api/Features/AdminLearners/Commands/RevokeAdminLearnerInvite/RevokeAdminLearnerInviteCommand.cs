using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.AdminLearners.Commands.RevokeAdminLearnerInvite;

public sealed record RevokeAdminLearnerInviteCommand(Guid Id) : IRequest<ErrorOr<Success>>;
