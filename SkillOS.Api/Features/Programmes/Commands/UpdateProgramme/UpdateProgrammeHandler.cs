using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Features.Programmes.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Programmes.Commands.UpdateProgramme;

public class UpdateProgrammeHandler : IRequestHandler<UpdateProgrammeCommand, ErrorOr<ProgrammeTableRowDto>>
{
    private readonly IProgrammeRepository _programmes;
    private readonly IFieldOfStudyRepository _fieldsOfStudy;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly IProgrammeIntakeRepository _programmeIntakes;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public UpdateProgrammeHandler(
        IProgrammeRepository programmes,
        IFieldOfStudyRepository fieldsOfStudy,
        IProgrammeCourseRepository programmeCourses,
        IProgrammeIntakeRepository programmeIntakes,
        IUserRepository users,
        IUserRoleRepository userRoles,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _programmes = programmes;
        _fieldsOfStudy = fieldsOfStudy;
        _programmeCourses = programmeCourses;
        _programmeIntakes = programmeIntakes;
        _users = users;
        _userRoles = userRoles;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<ProgrammeTableRowDto>> Handle(
        UpdateProgrammeCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            _userContext, _users, _userRoles, _localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;

        var entity = await _programmes.Get()
            .AsTracking()
            .Include(p => p.University)
            .FirstOrDefaultAsync(p => p.Id == request.Id && !p.IsDeleted, cancellationToken);

        if (entity is null)
        {
            return Error.NotFound(
                ErrorCodes.Programme.NotFound,
                _localizer[ErrorCodes.Programme.NotFound]);
        }

        if (!tenant.IsSuperAdmin && entity.UniversityId != tenant.UniversityId)
        {
            return Error.Forbidden(
                ErrorCodes.Tenant.AccountNotAssociatedWithInstitute,
                _localizer[ErrorCodes.Tenant.AccountNotAssociatedWithInstitute]);
        }

        var fieldOfStudyResult = await ProgrammeHelper.ResolveFieldOfStudyNameAsync(
            _fieldsOfStudy, request.FieldOfStudyId, _localizer, cancellationToken);
        if (fieldOfStudyResult.IsError)
        {
            return fieldOfStudyResult.Errors;
        }
        var fieldOfStudyName = fieldOfStudyResult.Value;

        var codeResult = await ProgrammeHelper.EnsureUniqueCodeAsync(
            _programmes, entity.UniversityId, request.Code, entity.Id, _localizer, cancellationToken);
        if (codeResult.IsError)
        {
            return codeResult.Errors;
        }
        var normalizedCode = codeResult.Value;

        var trimmedName = request.Name.Trim();
        if (!string.Equals(entity.Name, trimmedName, StringComparison.OrdinalIgnoreCase))
        {
            entity.Slug = await ProgrammeHelper.GenerateUniqueSlugAsync(
                _programmes, entity.UniversityId, trimmedName, entity.Id, cancellationToken);
        }

        entity.Name = trimmedName;
        entity.Code = normalizedCode;
        entity.EducationLevel = request.EducationLevel;
        entity.FieldOfStudyId = request.FieldOfStudyId;
        entity.DurationYears = request.DurationYears;
        entity.ProgramMode = request.ProgramMode;
        entity.TuitionFee = request.TuitionFee;
        entity.EligibilityCriteria = string.IsNullOrWhiteSpace(request.EligibilityCriteria)
            ? null
            : request.EligibilityCriteria.Trim();
        entity.DegreeAwarded = string.IsNullOrWhiteSpace(request.DegreeAwarded)
            ? null
            : request.DegreeAwarded.Trim();
        entity.Status = request.Status;

        await _programmes.SaveChangesAsync(cancellationToken);

        var coursesCount = await _programmeCourses.Get()
            .CountAsync(pc => pc.ProgrammeId == entity.Id && !pc.IsDeleted && pc.IsActive, cancellationToken);
        var intakesCount = await _programmeIntakes.Get()
            .CountAsync(i => i.ProgrammeId == entity.Id && !i.IsDeleted, cancellationToken);

        return ProgrammeHelper.ToRowDto(
            entity,
            entity.University?.Name ?? string.Empty,
            fieldOfStudyName,
            coursesCount,
            intakesCount);
    }
}
