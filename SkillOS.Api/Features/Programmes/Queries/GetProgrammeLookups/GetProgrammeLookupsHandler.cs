using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Programmes.Queries.GetProgrammeLookups;

public class GetProgrammeLookupsHandler : IRequestHandler<GetProgrammeLookupsQuery, ErrorOr<ProgrammeLookupsDto>>
{
    private readonly IFieldOfStudyRepository _fieldsOfStudy;
    private readonly IUniversityRepository _universities;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public GetProgrammeLookupsHandler(
        IFieldOfStudyRepository fieldsOfStudy,
        IUniversityRepository universities,
        IUserRepository users,
        IUserRoleRepository userRoles,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _fieldsOfStudy = fieldsOfStudy;
        _universities = universities;
        _users = users;
        _userRoles = userRoles;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<ProgrammeLookupsDto>> Handle(
        GetProgrammeLookupsQuery request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            _userContext, _users, _userRoles, _localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;

        var fieldsOfStudy = await _fieldsOfStudy.Get()
            .AsNoTracking()
            .Where(f => !f.IsDeleted && f.IsActive)
            .OrderBy(f => f.DisplayOrder)
            .ThenBy(f => f.Name)
            .Select(f => new ProgrammeFieldOfStudyOptionDto
            {
                Id = f.Id,
                Name = f.Name,
            })
            .ToListAsync(cancellationToken);

        var universitiesQuery = _universities.Get()
            .AsNoTracking()
            .Where(u => !u.IsDeleted);

        if (!tenant.IsSuperAdmin && tenant.UniversityId.HasValue)
        {
            universitiesQuery = universitiesQuery.Where(u => u.Id == tenant.UniversityId.Value);
        }

        var universities = await universitiesQuery
            .OrderBy(u => u.Name)
            .Select(u => new ProgrammeUniversityOptionDto
            {
                Id = u.Id,
                Name = u.Name,
            })
            .ToListAsync(cancellationToken);

        return new ProgrammeLookupsDto
        {
            FieldsOfStudy = fieldsOfStudy,
            Universities = universities,
            IsSuperAdmin = tenant.IsSuperAdmin,
        };
    }
}
