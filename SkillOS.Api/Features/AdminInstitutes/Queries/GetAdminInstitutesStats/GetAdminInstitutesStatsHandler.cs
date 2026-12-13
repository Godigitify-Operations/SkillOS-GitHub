using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutesStats;

/// <summary>The three tiles above the Institutes list.</summary>
public sealed class GetAdminInstitutesStatsHandler
    : IRequestHandler<GetAdminInstitutesStatsQuery, ErrorOr<AdminInstitutesStatsDto>>
{
    private readonly IUniversityRepository _universities;
    private readonly IUserRepository _users;
    private readonly IInstituteAdminInvitationRepository _invitations;

    public GetAdminInstitutesStatsHandler(
        IUniversityRepository universities,
        IUserRepository users,
        IInstituteAdminInvitationRepository invitations)
    {
        _universities = universities;
        _users = users;
        _invitations = invitations;
    }

    public async Task<ErrorOr<AdminInstitutesStatsDto>> Handle(
        GetAdminInstitutesStatsQuery request,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var weekFromNow = now.AddDays(7);

        var total = await _universities.Get().CountAsync(u => !u.IsDeleted, cancellationToken);

        var activeAdmins = await _users.Get().CountAsync(u => u.IsActive
            && u.UniversityId != null
            && u.UserRoles.Any(r => r.RoleId == SystemRoles.InstituteAdmin && !r.IsDeleted), cancellationToken);

        var pending = _invitations.Get().Where(i => i.Status == InvitationStatus.Pending && i.ExpiresAt >= now);
        var pendingCount = await pending.CountAsync(cancellationToken);
        var expiringSoon = await pending.CountAsync(i => i.ExpiresAt < weekFromNow, cancellationToken);

        return new AdminInstitutesStatsDto(total, activeAdmins, pendingCount, expiringSoon);
    }
}
