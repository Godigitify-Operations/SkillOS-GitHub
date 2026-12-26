using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Programmes.Commands.DeleteProgramme;

public class DeleteProgrammeHandler : IRequestHandler<DeleteProgrammeCommand, ErrorOr<Success>>
{
    private readonly IProgrammeRepository _programmes;
    private readonly ICohortRepository _cohorts;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly IProgrammeIntakeRepository _programmeIntakes;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public DeleteProgrammeHandler(
        IProgrammeRepository programmes,
        ICohortRepository cohorts,
        IProgrammeCourseRepository programmeCourses,
        IProgrammeIntakeRepository programmeIntakes,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _programmes = programmes;
        _cohorts = cohorts;
        _programmeCourses = programmeCourses;
        _programmeIntakes = programmeIntakes;
        _users = users;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(
        DeleteProgrammeCommand request,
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

        var hasActiveCohorts = await _cohorts.Get()
            .AnyAsync(c => c.ProgrammeId == entity.Id && !c.IsDeleted, cancellationToken);
        if (hasActiveCohorts)
        {
            return Error.Conflict(
                ErrorCodes.Programme.HasCohorts,
                _localizer[ErrorCodes.Programme.HasCohorts]);
        }

        var hasActiveCourses = await _programmeCourses.Get()
            .AnyAsync(pc => pc.ProgrammeId == entity.Id && !pc.IsDeleted, cancellationToken);
        if (hasActiveCourses)
        {
            return Error.Conflict(
                ErrorCodes.Programme.HasCourses,
                _localizer[ErrorCodes.Programme.HasCourses]);
        }

        var hasActiveIntakes = await _programmeIntakes.Get()
            .AnyAsync(i => i.ProgrammeId == entity.Id && !i.IsDeleted, cancellationToken);
        if (hasActiveIntakes)
        {
            return Error.Conflict(
                ErrorCodes.Programme.HasIntakes,
                _localizer[ErrorCodes.Programme.HasIntakes]);
        }

        await _programmes.SoftDeleteAsync(entity, cancellationToken);
        return Result.Success;
    }
}
