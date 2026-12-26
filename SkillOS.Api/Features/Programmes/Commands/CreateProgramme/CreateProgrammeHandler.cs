using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Api.Features.Programmes.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Programmes.Commands.CreateProgramme;

public class CreateProgrammeHandler : IRequestHandler<CreateProgrammeCommand, ErrorOr<ProgrammeTableRowDto>>
{
    private readonly IProgrammeRepository _programmes;
    private readonly IUniversityRepository _universities;
    private readonly IFieldOfStudyRepository _fieldsOfStudy;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public CreateProgrammeHandler(
        IProgrammeRepository programmes,
        IUniversityRepository universities,
        IFieldOfStudyRepository fieldsOfStudy,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _programmes = programmes;
        _universities = universities;
        _fieldsOfStudy = fieldsOfStudy;
        _users = users;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<ProgrammeTableRowDto>> Handle(
        CreateProgrammeCommand request,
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
        var targetUniversityId = tenant.IsSuperAdmin
            ? (request.UniversityId ?? tenant.UniversityId)
            : tenant.UniversityId;

        if (!targetUniversityId.HasValue || targetUniversityId.Value == Guid.Empty)
        {
            return Error.Validation(
                ErrorCodes.Programme.UniversityRequired,
                _localizer[ErrorCodes.Programme.UniversityRequired]);
        }

        var universityName = await _universities.Get()
            .AsNoTracking()
            .Where(u => u.Id == targetUniversityId.Value && !u.IsDeleted)
            .Select(u => u.Name)
            .FirstOrDefaultAsync(cancellationToken);

        if (universityName is null)
        {
            return Error.NotFound(
                ErrorCodes.Programme.UniversityNotFound,
                _localizer[ErrorCodes.Programme.UniversityNotFound]);
        }

        var fieldOfStudyResult = await ProgrammeHelper.ResolveFieldOfStudyNameAsync(
            _fieldsOfStudy, request.FieldOfStudyId, _localizer, cancellationToken);
        if (fieldOfStudyResult.IsError)
        {
            return fieldOfStudyResult.Errors;
        }
        var fieldOfStudyName = fieldOfStudyResult.Value;

        var codeResult = await ProgrammeHelper.EnsureUniqueCodeAsync(
            _programmes, targetUniversityId.Value, request.Code, null, _localizer, cancellationToken);
        if (codeResult.IsError)
        {
            return codeResult.Errors;
        }
        var normalizedCode = codeResult.Value;

        var slug = await ProgrammeHelper.GenerateUniqueSlugAsync(
            _programmes, targetUniversityId.Value, request.Name, null, cancellationToken);

        var entity = new Programme
        {
            UniversityId = targetUniversityId.Value,
            Name = request.Name.Trim(),
            Code = normalizedCode,
            Slug = slug,
            EducationLevel = request.EducationLevel,
            FieldOfStudyId = request.FieldOfStudyId,
            DurationYears = request.DurationYears,
            ProgramMode = request.ProgramMode,
            TuitionFee = request.TuitionFee,
            EligibilityCriteria = string.IsNullOrWhiteSpace(request.EligibilityCriteria)
                ? null
                : request.EligibilityCriteria.Trim(),
            DegreeAwarded = string.IsNullOrWhiteSpace(request.DegreeAwarded)
                ? null
                : request.DegreeAwarded.Trim(),
            Status = request.Status,
            IsActive = true,
        };

        await _programmes.AddAsync(entity, cancellationToken);
        await _programmes.SaveChangesAsync(cancellationToken);

        return ProgrammeHelper.ToRowDto(entity, universityName, fieldOfStudyName);
    }
}
