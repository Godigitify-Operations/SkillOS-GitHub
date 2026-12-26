using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.UpdateCohortStatus;

public class UpdateCohortStatusHandler : IRequestHandler<UpdateCohortStatusCommand, ErrorOr<Success>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public UpdateCohortStatusHandler(
        ICohortRepository cohortRepository,
        ICohortTenantScope tenantScope,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _tenantScope = tenantScope;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(
        UpdateCohortStatusCommand request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(scopedUniversityId, cancellationToken);
        if (!batchScope.HasCohort(request.Id))
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        if (!Enum.IsDefined(typeof(CohortStatus), request.Status))
        {
            return Error.Validation(
                ErrorCodes.Cohort.InvalidStatusTransition,
                _localizer[ErrorCodes.Cohort.InvalidStatusTransition]);
        }

        var cohort = await _cohortRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(c => c.Id == request.Id && !c.IsDeleted, cancellationToken);

        if (cohort == null || cohort.UniversityId != scopedUniversityId)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        if (cohort.Status == request.Status)
        {
            return Result.Success;
        }

        if (cohort.Status == CohortStatus.Cancelled || cohort.Status == CohortStatus.Completed)
        {
            return Error.Validation(
                ErrorCodes.Cohort.InvalidStatusTransition,
                _localizer[ErrorCodes.Cohort.InvalidStatusTransition]);
        }

        cohort.Status = request.Status;

        await _cohortRepository.UpdateAsync(cohort, cancellationToken);

        return Result.Success;
    }
}
