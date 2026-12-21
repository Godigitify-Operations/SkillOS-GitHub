using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Programmes.Queries.GetProgrammeById;

public class GetProgrammeByIdHandler : IRequestHandler<GetProgrammeByIdQuery, ErrorOr<ProgrammeTableRowDto>>
{
    private readonly IProgrammeRepository _programmes;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public GetProgrammeByIdHandler(
        IProgrammeRepository programmes,
        IUserRepository users,
        IUserRoleRepository userRoles,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _programmes = programmes;
        _users = users;
        _userRoles = userRoles;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<ProgrammeTableRowDto>> Handle(
        GetProgrammeByIdQuery request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            _userContext, _users, _userRoles, _localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;

        var query = _programmes.Get()
            .AsNoTracking()
            .Where(p => p.Id == request.Id && !p.IsDeleted);

        if (!tenant.IsSuperAdmin)
        {
            query = query.Where(p => p.UniversityId == tenant.UniversityId);
        }

        var programme = await query
            .Select(p => new ProgrammeTableRowDto
            {
                Id = p.Id,
                UniversityId = p.UniversityId,
                UniversityName = p.University != null ? p.University.Name : string.Empty,
                Name = p.Name,
                Code = p.Code,
                Slug = p.Slug,
                EducationLevel = p.EducationLevel,
                FieldOfStudyId = p.FieldOfStudyId,
                FieldOfStudyName = p.FieldOfStudy != null ? p.FieldOfStudy.Name : null,
                DurationYears = p.DurationYears,
                ProgramMode = p.ProgramMode,
                TuitionFee = p.TuitionFee,
                EligibilityCriteria = p.EligibilityCriteria,
                DegreeAwarded = p.DegreeAwarded,
                Status = p.Status,
                CoursesCount = p.ProgrammeCourses.Count(pc => !pc.IsDeleted && pc.IsActive),
                IntakesCount = p.Intakes.Count(i => !i.IsDeleted),
                CreatedAt = p.CreatedAt,
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (programme is null)
        {
            return Error.NotFound(
                ErrorCodes.Programme.NotFound,
                _localizer[ErrorCodes.Programme.NotFound]);
        }

        return programme;
    }
}
