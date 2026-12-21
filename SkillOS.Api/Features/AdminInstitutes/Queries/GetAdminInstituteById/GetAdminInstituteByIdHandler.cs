using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstituteById;

/// <summary>
/// One institute with its Admins tab: accounts holding the InstituteAdmin role for it, then the
/// invitations still outstanding. Revoked and accepted invitations are history, not people, and are left out.
/// </summary>
public sealed class GetAdminInstituteByIdHandler
    : IRequestHandler<GetAdminInstituteByIdQuery, ErrorOr<AdminInstituteDetailDto>>
{
    private readonly IUniversityRepository _universities;
    private readonly IUserRepository _users;
    private readonly IInstituteAdminInvitationRepository _invitations;
    private readonly ILearnerRepository _learners;
    private readonly IStringLocalizer _localizer;

    public GetAdminInstituteByIdHandler(
        IUniversityRepository universities,
        IUserRepository users,
        IInstituteAdminInvitationRepository invitations,
        ILearnerRepository learners,
        IStringLocalizer localizer)
    {
        _universities = universities;
        _users = users;
        _invitations = invitations;
        _learners = learners;
        _localizer = localizer;
    }

    public async Task<ErrorOr<AdminInstituteDetailDto>> Handle(
        GetAdminInstituteByIdQuery request,
        CancellationToken cancellationToken)
    {
        var institute = await _universities.Get()
            .Where(u => u.Id == request.Id && !u.IsDeleted)
            .Select(u => new
            {
                u.Id,
                u.Name,
                u.ShortName,
                u.Code,
                u.Country,
                u.Region,
                u.City,
                u.Aliases,
                u.LogoUrl,
                ProgrammesCount = u.Programmes.Count(p => !p.IsDeleted),
                u.CreatedAt,
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (institute is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, _localizer[ErrorCodes.Institute.NotFound]);
        }

        var studentsCount = await _learners.Get().CountAsync(l => !l.IsDeleted && l.UniversityId == institute.Id, cancellationToken);

        var invitations = await _invitations.Get()
            .Where(i => i.UniversityId == institute.Id && i.Status != InvitationStatus.Revoked)
            .OrderByDescending(i => i.CreatedAt)
            .ToListAsync(cancellationToken);

        var adminAccounts = await _users.Get()
            .Where(u => u.UniversityId == institute.Id
                && u.UserRoles.Any(r => r.RoleId == SystemRoles.InstituteAdmin && !r.IsDeleted))
            .Select(u => new { u.Id, u.Email, u.UserName, u.Phone, u.IsActive, u.CreatedAt })
            .ToListAsync(cancellationToken);

        var now = DateTime.UtcNow;
        var admins = new List<InstituteAdminDto>();

        foreach (var account in adminAccounts)
        {
            // The name lives on the invitation that brought them in; an admin granted the role some
            // other way (Roles & Permissions) has none, and shows as their user name.
            var accepted = invitations.FirstOrDefault(i => i.UserId == account.Id && i.Status == InvitationStatus.Accepted);
            admins.Add(new InstituteAdminDto(
                $"user:{account.Id}",
                account.Id,
                null,
                accepted?.FullName ?? account.UserName,
                account.Email ?? account.UserName,
                account.Phone ?? accepted?.Phone,
                InstituteAdminInviteHelper.RoleLabel,
                account.IsActive ? "Active" : "Inactive",
                accepted?.CreatedAt,
                null,
                accepted?.AcceptedAt));
        }

        foreach (var invitation in invitations.Where(i => i.Status is InvitationStatus.Pending or InvitationStatus.Expired))
        {
            admins.Add(new InstituteAdminDto(
                $"invite:{invitation.Id}",
                null,
                invitation.Id,
                invitation.FullName,
                invitation.Email,
                invitation.Phone,
                InstituteAdminInviteHelper.RoleLabel,
                invitation.Status == InvitationStatus.Pending && invitation.ExpiresAt >= now ? "Pending" : "Expired",
                invitation.CreatedAt,
                invitation.ExpiresAt,
                null));
        }

        return new AdminInstituteDetailDto(
            institute.Id,
            institute.Name,
            institute.ShortName,
            institute.Code,
            institute.Country,
            institute.Region,
            institute.City,
            institute.Aliases,
            institute.LogoUrl,
            studentsCount,
            institute.ProgrammesCount,
            institute.CreatedAt,
            admins);
    }
}
