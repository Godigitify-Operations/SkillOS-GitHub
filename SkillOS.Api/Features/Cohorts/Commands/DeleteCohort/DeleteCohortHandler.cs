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
    private readonly ICohortMentorRepository _cohortMentorRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public DeleteCohortHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        ICohortMentorRepository cohortMentorRepository,
        IMentorInvitationRepository mentorInvitationRepository,
        IStudentInvitationRepository studentInvitationRepository,
        ICohortTenantScope tenantScope,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _cohortMentorRepository = cohortMentorRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _tenantScope = tenantScope;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(
        DeleteCohortCommand request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;

        var cohort = await _cohortRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(c => c.Id == request.Id && !c.IsDeleted, cancellationToken);

        if (cohort == null || cohort.UniversityId != scopedUniversityId)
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

        await using var tx = await _cohortRepository.BeginTransactionAsync(cancellationToken);
        try
        {
            var cohortMentors = await _cohortMentorRepository.Get()
                .AsTracking()
                .Where(cm => cm.CohortId == cohort.Id && !cm.IsDeleted)
                .ToListAsync(cancellationToken);
            foreach (var cm in cohortMentors)
            {
                await _cohortMentorRepository.SoftDeleteAsync(cm, cancellationToken);
            }

            var mentorInvites = await _mentorInvitationRepository.Get()
                .AsTracking()
                .Where(mi => mi.CohortId == cohort.Id && !mi.IsDeleted)
                .ToListAsync(cancellationToken);
            foreach (var mi in mentorInvites)
            {
                if (mi.Status == InvitationStatus.Pending)
                {
                    mi.Status = InvitationStatus.Revoked;
                }
                await _mentorInvitationRepository.SoftDeleteAsync(mi, cancellationToken);
            }

            var studentInvites = await _studentInvitationRepository.Get()
                .AsTracking()
                .Where(si => si.CohortId == cohort.Id && !si.IsDeleted)
                .ToListAsync(cancellationToken);
            foreach (var si in studentInvites)
            {
                if (si.Status == InvitationStatus.Pending)
                {
                    si.Status = InvitationStatus.Revoked;
                }
                await _studentInvitationRepository.SoftDeleteAsync(si, cancellationToken);
            }

            await _cohortRepository.SoftDeleteAsync(cohort, cancellationToken);
            await tx.CommitAsync(cancellationToken);
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }

        return Result.Success;
    }
}
