using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetContestInstitutions;

public sealed class GetContestInstitutionsHandler
    : IRequestHandler<GetContestInstitutionsQuery, ErrorOr<ContestInstitutionsLookupDto>>
{
    private readonly IUniversityRepository _universities;
    private readonly ICohortRepository _cohorts;
    private readonly ILearnerRepository _learners;
    private readonly IStudentInvitationRepository _studentInvitations;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetContestInstitutionsHandler(
        IUniversityRepository universities,
        ICohortRepository cohorts,
        ILearnerRepository learners,
        IStudentInvitationRepository studentInvitations,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _universities = universities;
        _cohorts = cohorts;
        _learners = learners;
        _studentInvitations = studentInvitations;
        _users = users;
        _userRoles = userRoles;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<ContestInstitutionsLookupDto>> Handle(
        GetContestInstitutionsQuery request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteContestTenantHelper.ResolveTenantContextAsync(
            _userContext,
            _users,
            _userRoles,
            _localizer,
            cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;

        var globalLearnerCount = tenant.IsSuperAdmin
            ? await _users.Get()
                .AsNoTracking()
                .CountAsync(
                    u => !u.IsDeleted
                      && u.IsActive
                      && u.UserRoles.Any(ur => ur.RoleId == SystemRoles.Learner && !ur.IsDeleted && ur.IsActive),
                    cancellationToken)
            : 0;

        var universities = await _universities.Get()
            .AsNoTracking()
            .Where(u => !u.IsDeleted && u.IsActive
                     && (tenant.IsSuperAdmin || u.Id == tenant.UniversityId))
            .OrderBy(u => u.Name)
            .Select(u => new { u.Id, u.Name, u.Slug })
            .ToListAsync(cancellationToken);

        var universityIds = universities.Select(u => u.Id).ToList();

        var cohortRows = universityIds.Count == 0
            ? new List<(Guid UniversityId, Guid Id, string Name, string Code)>()
            : (await _cohorts.Get()
                .AsNoTracking()
                .Where(c => !c.IsDeleted && c.IsActive && c.UniversityId.HasValue && universityIds.Contains(c.UniversityId.Value))
                .OrderBy(c => c.Name)
                .Select(c => new { UniversityId = c.UniversityId!.Value, c.Id, c.Name, c.Code })
                .ToListAsync(cancellationToken))
                .Select(c => (c.UniversityId, c.Id, c.Name, c.Code))
                .ToList();

        var cohortIds = cohortRows.Select(c => c.Id).ToList();

        var enrolledCounts = cohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _learners.Get()
                .AsNoTracking()
                .Where(l => !l.IsDeleted && l.CohortId.HasValue && cohortIds.Contains(l.CohortId.Value))
                .GroupBy(l => l.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        var pendingCounts = cohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _studentInvitations.Get()
                .AsNoTracking()
                .Where(si => !si.IsDeleted
                          && si.Status == InvitationStatus.Pending
                          && si.CohortId.HasValue
                          && cohortIds.Contains(si.CohortId.Value))
                .GroupBy(si => si.CohortId!.Value)
                .ToDictionaryAsync(g => g.Key, g => g.Count(), cancellationToken);

        var cohortsByUniversity = cohortRows
            .GroupBy(c => c.UniversityId)
            .ToDictionary(
                g => g.Key,
                g => g.Select(c =>
                {
                    var enrolled = enrolledCounts.GetValueOrDefault(c.Id, 0);
                    var pending = pendingCounts.GetValueOrDefault(c.Id, 0);
                    return new ContestInstitutionCohortDto(c.Id, c.Name, c.Code, enrolled + pending);
                }).ToList());

        var institutionDtos = universities
            .Select(u => new ContestInstitutionOptionDto(
                u.Id,
                u.Name,
                u.Slug,
                cohortsByUniversity.TryGetValue(u.Id, out var cohorts)
                    ? cohorts
                    : new List<ContestInstitutionCohortDto>()))
            .ToList();

        return new ContestInstitutionsLookupDto(institutionDtos, globalLearnerCount);
    }
}
