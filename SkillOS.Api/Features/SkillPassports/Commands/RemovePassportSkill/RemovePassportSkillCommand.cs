using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.SkillPassports.Commands.RemovePassportSkill;

public sealed record RemovePassportSkillCommand(Guid SkillId) : IRequest<ErrorOr<Deleted>>;
