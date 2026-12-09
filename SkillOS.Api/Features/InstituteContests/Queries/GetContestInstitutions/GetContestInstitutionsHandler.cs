using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Queries.GetContestInstitutions;

public sealed class GetContestInstitutionsHandler
    : IRequestHandler<GetContestInstitutionsQuery, ErrorOr<IReadOnlyList<ContestInstitutionOptionDto>>>
{
    private readonly IUniversityRepository _universities;
    private readonly ICohortRepository _cohorts;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IStringLocalizer _localizer;
    private readonly UserContext _userContext;

    public GetContestInstitutionsHandler(
        IUniversityRepository universities,
        ICohortRepository cohorts,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        UserContext userContext)
    {
        _universities = universities;
        _cohorts = cohorts;
        _users = users;
        _userRoles = userRoles;
        _localizer = localizer;
        _userContext = userContext;
    }

    public async Task<ErrorOr<IReadOnlyList<ContestInstitutionOptionDto>>> Handle(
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

        var universities = await _universities.Get()
            .AsNoTracking()
            .Where(u => !u.IsDeleted && u.IsActive
                     && (tenant.IsSuperAdmin || u.Id == tenant.UniversityId))
            .OrderBy(u => u.Name)
            .Select(u => new { u.Id, u.Name, u.Slug })
            .ToListAsync(cancellationToken);

        var universityIds = universities.Select(u => u.Id).ToList();

        var cohortsByUniversity = universityIds.Count == 0
            ? new Dictionary<Guid, List<ContestInstitutionCohortDto>>()
            : (await _cohorts.Get()
                .AsNoTracking()
                .Where(c => !c.IsDeleted && c.IsActive && c.UniversityId.HasValue && universityIds.Contains(c.UniversityId.Value))
                .OrderBy(c => c.Name)
                .Select(c => new { UniversityId = c.UniversityId!.Value, c.Id, c.Name, c.Code })
                .ToListAsync(cancellationToken))
                .GroupBy(c => c.UniversityId)
                .ToDictionary(
                    g => g.Key,
                    g => g.Select(c => new ContestInstitutionCohortDto(c.Id, c.Name, c.Code)).ToList());

        return universities
            .Select(u => new ContestInstitutionOptionDto(
                u.Id,
                u.Name,
                u.Slug,
                cohortsByUniversity.TryGetValue(u.Id, out var cohorts)
                    ? cohorts
                    : new List<ContestInstitutionCohortDto>()))
            .ToList();
    }
}
