using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.RemoveCohortMentor;

public class RemoveCohortMentorHandler : IRequestHandler<RemoveCohortMentorCommand, ErrorOr<bool>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMentorRepository _cohortMentorRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public RemoveCohortMentorHandler(
        ICohortRepository cohortRepository,
        ICohortMentorRepository cohortMentorRepository,
        IMentorInvitationRepository mentorInvitationRepository,
        ICohortTenantScope tenantScope,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _cohortMentorRepository = cohortMentorRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
        _tenantScope = tenantScope;
        _localizer = localizer;
    }

    public async Task<ErrorOr<bool>> Handle(
        RemoveCohortMentorCommand request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(scopedUniversityId, cancellationToken);
        if (!batchScope.HasCohort(request.CohortId))
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        var cohort = await _cohortRepository.Get()
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == request.CohortId && !c.IsDeleted, cancellationToken);

        if (cohort == null || cohort.UniversityId != scopedUniversityId)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        if (cohort.Status == CohortStatus.Completed || cohort.Status == CohortStatus.Cancelled)
        {
            return Error.Validation(
                ErrorCodes.Cohort.CannotModifyClosedMentor,
                _localizer[ErrorCodes.Cohort.CannotModifyClosedMentor]);
        }

        var cohortMentor = await _cohortMentorRepository.Get()
            .FirstOrDefaultAsync(cm => cm.CohortId == cohort.Id && cm.Id == request.MentorId && !cm.IsDeleted, cancellationToken);

        if (cohortMentor != null)
        {
            await _cohortMentorRepository.SoftDeleteAsync(cohortMentor, cancellationToken);
            return true;
        }

        var invitation = await _mentorInvitationRepository.Get()
            .FirstOrDefaultAsync(mi => mi.CohortId == cohort.Id && mi.Id == request.MentorId && !mi.IsDeleted, cancellationToken);

        if (invitation != null)
        {
            invitation.Status = InvitationStatus.Revoked;
            await _mentorInvitationRepository.SoftDeleteAsync(invitation, cancellationToken);
            return true;
        }

        return Error.NotFound(ErrorCodes.Cohort.MentorNotFound, _localizer[ErrorCodes.Cohort.MentorNotFound]);
    }
}
