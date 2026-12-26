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
    private readonly IUniversityRepository _universities;
    private readonly IFieldOfStudyRepository _fieldsOfStudy;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly IProgrammeIntakeRepository _programmeIntakes;
    private readonly ICohortRepository _cohorts;
    private readonly IStudentInvitationRepository _studentInvitations;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public UpdateProgrammeHandler(
        IProgrammeRepository programmes,
        IUniversityRepository universities,
        IFieldOfStudyRepository fieldsOfStudy,
        IProgrammeCourseRepository programmeCourses,
        IProgrammeIntakeRepository programmeIntakes,
        ICohortRepository cohorts,
        IStudentInvitationRepository studentInvitations,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _programmes = programmes;
        _universities = universities;
        _fieldsOfStudy = fieldsOfStudy;
        _programmeCourses = programmeCourses;
        _programmeIntakes = programmeIntakes;
        _cohorts = cohorts;
        _studentInvitations = studentInvitations;
        _users = users;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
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
        var batchScope = await _instructorBatchScope.ResolveAsync(tenant.UniversityId, cancellationToken);
        if (batchScope.IsBatchScoped)
        {
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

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

        var targetUniversityId = entity.UniversityId;
        var targetUniversityName = entity.University?.Name ?? string.Empty;
        if (tenant.IsSuperAdmin && request.UniversityId.HasValue && request.UniversityId.Value != entity.UniversityId)
        {
            var hasCohorts = await _cohorts.Get()
                .AnyAsync(c => c.ProgrammeId == entity.Id && !c.IsDeleted, cancellationToken);
            if (hasCohorts)
            {
                return Error.Conflict(
                    ErrorCodes.Programme.HasCohorts,
                    _localizer[ErrorCodes.Programme.HasCohorts]);
            }

            var hasCourses = await _programmeCourses.Get()
                .AnyAsync(pc => pc.ProgrammeId == entity.Id && !pc.IsDeleted, cancellationToken);
            if (hasCourses)
            {
                return Error.Conflict(
                    ErrorCodes.Programme.HasCourses,
                    _localizer[ErrorCodes.Programme.HasCourses]);
            }

            var hasIntakes = await _programmeIntakes.Get()
                .AnyAsync(i => i.ProgrammeId == entity.Id && !i.IsDeleted, cancellationToken);
            if (hasIntakes)
            {
                return Error.Conflict(
                    ErrorCodes.Programme.HasIntakes,
                    _localizer[ErrorCodes.Programme.HasIntakes]);
            }

            var hasInvitations = await _studentInvitations.Get()
                .AnyAsync(si => si.ProgrammeId == entity.Id && !si.IsDeleted, cancellationToken);
            if (hasInvitations)
            {
                return Error.Conflict(
                    ErrorCodes.Programme.HasCohorts,
                    "Cannot move programme to another institute while student invitations reference it.");
            }

            var targetUniversity = await _universities.Get()
                .AsNoTracking()
                .Where(u => u.Id == request.UniversityId.Value && !u.IsDeleted)
                .Select(u => new { u.Id, u.Name })
                .FirstOrDefaultAsync(cancellationToken);

            if (targetUniversity is null)
            {
                return Error.NotFound(
                    ErrorCodes.Institute.NotFound,
                    _localizer[ErrorCodes.Institute.NotFound]);
            }

            targetUniversityId = targetUniversity.Id;
            targetUniversityName = targetUniversity.Name;
        }

        var fieldOfStudyResult = await ProgrammeHelper.ResolveFieldOfStudyNameAsync(
            _fieldsOfStudy, request.FieldOfStudyId, _localizer, cancellationToken);
        if (fieldOfStudyResult.IsError)
        {
            return fieldOfStudyResult.Errors;
        }
        var fieldOfStudyName = fieldOfStudyResult.Value;

        var codeResult = await ProgrammeHelper.EnsureUniqueCodeAsync(
            _programmes, targetUniversityId, request.Code, entity.Id, _localizer, cancellationToken);
        if (codeResult.IsError)
        {
            return codeResult.Errors;
        }
        var normalizedCode = codeResult.Value;

        var trimmedName = request.Name.Trim();
        if (!string.Equals(entity.Name, trimmedName, StringComparison.OrdinalIgnoreCase)
            || targetUniversityId != entity.UniversityId)
        {
            entity.Slug = await ProgrammeHelper.GenerateUniqueSlugAsync(
                _programmes, targetUniversityId, trimmedName, entity.Id, cancellationToken);
        }

        entity.UniversityId = targetUniversityId;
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
            targetUniversityName,
            fieldOfStudyName,
            coursesCount,
            intakesCount);
    }
}
