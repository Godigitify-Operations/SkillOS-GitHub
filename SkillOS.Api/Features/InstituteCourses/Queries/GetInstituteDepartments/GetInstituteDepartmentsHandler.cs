using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteDepartments;

public class GetInstituteDepartmentsHandler : IRequestHandler<GetInstituteDepartmentsQuery, ErrorOr<List<DepartmentOptionDto>>>
{
    private readonly IProgrammeRepository _programmes;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public GetInstituteDepartmentsHandler(
        IProgrammeRepository programmes,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _programmes = programmes;
        _users = users;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<List<DepartmentOptionDto>>> Handle(
        GetInstituteDepartmentsQuery request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            _userContext, _users, _userRoles, _localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;
        var effectiveUniversityId = tenant.IsSuperAdmin
            ? request.UniversityId
            : tenant.UniversityId;

        var query = _programmes.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.Status == ProgrammeStatus.Active);

        if (effectiveUniversityId.HasValue && effectiveUniversityId.Value != Guid.Empty)
        {
            query = query.Where(p => p.UniversityId == effectiveUniversityId.Value);
        }

        var batchScope = await _instructorBatchScope.ResolveAsync(effectiveUniversityId, cancellationToken);
        if (batchScope.IsBatchScoped)
        {
            query = query.Where(p => batchScope.AssignedProgrammeIds.Contains(p.Id));
        }

        return await query
            .OrderBy(p => p.Name)
            .Select(p => new DepartmentOptionDto
            {
                Id = p.Id,
                Name = p.Name,
                UniversityId = p.UniversityId,
            })
            .ToListAsync(cancellationToken);
    }
}
