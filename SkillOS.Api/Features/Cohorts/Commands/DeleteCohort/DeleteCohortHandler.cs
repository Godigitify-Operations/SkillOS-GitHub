using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.DeleteCohort;

public class DeleteCohortHandler : IRequestHandler<DeleteCohortCommand, ErrorOr<Success>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public DeleteCohortHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        ICohortTenantScope tenantScope,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _tenantScope = tenantScope;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(
        DeleteCohortCommand request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveScopedUniversityIdAsync(PermissionType.Delete, cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;

        var cohort = await _cohortRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(c => c.Id == request.Id && !c.IsDeleted, cancellationToken);

        if (cohort == null || (scopedUniversityId.HasValue && cohort.UniversityId != scopedUniversityId.Value))
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        var hasMembers = await _memberRepository.Get()
            .AnyAsync(m => m.CohortId == cohort.Id && !m.IsDeleted, cancellationToken);
        if (hasMembers)
        {
            return Error.Conflict(
                ErrorCodes.Cohort.CannotDeleteWithMembers,
                _localizer[ErrorCodes.Cohort.CannotDeleteWithMembers]);
        }

        if (cohort.Status == CohortStatus.InProgress || cohort.Status == CohortStatus.Completed)
        {
            return Error.Validation(
                ErrorCodes.Cohort.CannotDeleteActiveOrCompleted,
                _localizer[ErrorCodes.Cohort.CannotDeleteActiveOrCompleted]);
        }

        cohort.IsDeleted = true;
        cohort.UpdatedAt = DateTime.UtcNow;

        await _cohortRepository.SaveChangesAsync(cancellationToken);

        return Result.Success;
    }
}
