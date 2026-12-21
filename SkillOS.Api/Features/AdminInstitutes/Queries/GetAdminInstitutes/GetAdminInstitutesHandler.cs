using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstitutes;

/// <summary>The Institutes list: newest first, with admin and student counts per row.</summary>
public sealed class GetAdminInstitutesHandler
    : IRequestHandler<GetAdminInstitutesQuery, ErrorOr<PagedResult<AdminInstituteListItemDto>>>
{
    private readonly IUniversityRepository _universities;
    private readonly IUserRepository _users;
    private readonly IInstituteAdminInvitationRepository _invitations;
    private readonly ILearnerRepository _learners;

    public GetAdminInstitutesHandler(
        IUniversityRepository universities,
        IUserRepository users,
        IInstituteAdminInvitationRepository invitations,
        ILearnerRepository learners)
    {
        _universities = universities;
        _users = users;
        _invitations = invitations;
        _learners = learners;
    }

    public async Task<ErrorOr<PagedResult<AdminInstituteListItemDto>>> Handle(
        GetAdminInstitutesQuery request,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;

        var admins = _users.Get().Where(u => u.IsActive
            && u.UniversityId != null
            && u.UserRoles.Any(r => r.RoleId == SystemRoles.InstituteAdmin && !r.IsDeleted));
        var pending = _invitations.Get().Where(i => i.Status == InvitationStatus.Pending && i.ExpiresAt >= now);
        var learners = _learners.Get().Where(l => !l.IsDeleted);

        var query = _universities.Get().Where(u => !u.IsDeleted);

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLower();
            query = query.Where(u => u.Name.ToLower().Contains(term)
                || (u.ShortName != null && u.ShortName.ToLower().Contains(term))
                || (u.Code != null && u.Code.ToLower().Contains(term))
                || u.City.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(request.Name))
        {
            var name = request.Name.Trim().ToLower();
            query = query.Where(u => u.Name.ToLower().Contains(name)
                || (u.ShortName != null && u.ShortName.ToLower().Contains(name)));
        }

        if (!string.IsNullOrWhiteSpace(request.Code))
        {
            var code = request.Code.Trim().ToLower();
            query = query.Where(u => u.Code != null && u.Code.ToLower().Contains(code));
        }

        if (!string.IsNullOrWhiteSpace(request.State))
        {
            var state = request.State.Trim().ToLower();
            query = query.Where(u => u.Region != null && u.Region.ToLower() == state);
        }

        switch (request.AdminStatus?.Trim().ToLowerInvariant())
        {
            case AdminStatusFilter.Active:
                query = query.Where(u => admins.Any(a => a.UniversityId == u.Id));
                break;
            case AdminStatusFilter.Pending:
                query = query.Where(u => !admins.Any(a => a.UniversityId == u.Id)
                    && pending.Any(i => i.UniversityId == u.Id));
                break;
            case AdminStatusFilter.None:
                query = query.Where(u => !admins.Any(a => a.UniversityId == u.Id)
                    && !pending.Any(i => i.UniversityId == u.Id));
                break;
        }

        if (request.MinStudents.HasValue)
        {
            var min = request.MinStudents.Value;
            query = query.Where(u => learners.Count(l => l.UniversityId == u.Id) >= min);
        }

        if (request.MaxStudents.HasValue)
        {
            var max = request.MaxStudents.Value;
            query = query.Where(u => learners.Count(l => l.UniversityId == u.Id) <= max);
        }

        var total = await query.CountAsync(cancellationToken);

        var rows = await query
            .OrderByDescending(u => u.CreatedAt)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(u => new AdminInstituteListItemDto(
                u.Id,
                u.Name,
                u.ShortName,
                u.Code,
                u.City,
                u.Region,
                u.Country,
                u.LogoUrl,
                admins.Count(a => a.UniversityId == u.Id),
                pending.Count(i => i.UniversityId == u.Id),
                learners.Count(l => l.UniversityId == u.Id),
                u.CreatedAt))
            .ToListAsync(cancellationToken);

        return new PagedResult<AdminInstituteListItemDto>
        {
            Items = rows,
            TotalCount = total,
            Page = request.Page,
            PageSize = request.PageSize,
        };
    }
}
