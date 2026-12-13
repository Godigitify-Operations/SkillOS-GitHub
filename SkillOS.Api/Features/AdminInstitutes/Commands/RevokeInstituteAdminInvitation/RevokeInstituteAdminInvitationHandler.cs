using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.RevokeInstituteAdminInvitation;

/// <summary>Withdraws a pending invitation; its link answers "revoked" from then on.</summary>
public sealed class RevokeInstituteAdminInvitationHandler
    : IRequestHandler<RevokeInstituteAdminInvitationCommand, ErrorOr<Success>>
{
    private readonly IInstituteAdminInvitationRepository _invitations;
    private readonly IStringLocalizer _localizer;

    public RevokeInstituteAdminInvitationHandler(IInstituteAdminInvitationRepository invitations, IStringLocalizer localizer)
    {
        _invitations = invitations;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(
        RevokeInstituteAdminInvitationCommand request,
        CancellationToken cancellationToken)
    {
        var exists = await _invitations.Get()
            .AnyAsync(i => i.Id == request.InvitationId && i.UniversityId == request.Id, cancellationToken);

        if (!exists)
        {
            return Error.NotFound(ErrorCodes.Institute.InviteNotFound, _localizer[ErrorCodes.Institute.InviteNotFound]);
        }

        // Conditional on Pending, so a revoke racing an accept cannot undo an account that now exists.
        var now = DateTime.UtcNow;
        var revoked = await _invitations.Get()
            .Where(i => i.Id == request.InvitationId && i.Status == InvitationStatus.Pending)
            .ExecuteUpdateAsync(s => s
                .SetProperty(i => i.Status, InvitationStatus.Revoked)
                .SetProperty(i => i.UpdatedAt, now), cancellationToken);

        if (revoked == 0)
        {
            return Error.Conflict(ErrorCodes.Institute.InvitationNotPending, _localizer[ErrorCodes.Institute.InvitationNotPending]);
        }

        return Result.Success;
    }
}
