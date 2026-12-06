using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteContests.DTOs;

namespace SkillOS.Api.Features.InstituteContests.Commands.ResolveContestIntegrityAlert;

public sealed record ResolveContestIntegrityAlertCommand(
    string Slug,
    Guid AlertId,
    bool? Resolved = null) : IRequest<ErrorOr<ContestIntegrityAlertDto>>;
