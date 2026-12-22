using System.Linq;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortMentors;

public class GetCohortMentorsHandler : IRequestHandler<GetCohortMentorsQuery, ErrorOr<CohortMentorsResponseDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMentorRepository _cohortMentorRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public GetCohortMentorsHandler(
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

    public async Task<ErrorOr<CohortMentorsResponseDto>> Handle(
        GetCohortMentorsQuery request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveTenantContextAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var tenant = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(tenant.UniversityId, cancellationToken);

        var cohort = await _cohortRepository.Get()
            .AsNoTracking()
            .Include(c => c.LeadInstructor)
                .ThenInclude(i => i!.User)
            .FirstOrDefaultAsync(c => c.Id == request.CohortId && !c.IsDeleted, cancellationToken);

        if (cohort == null || (!tenant.IsSuperAdmin && cohort.UniversityId != tenant.UniversityId) || !batchScope.HasCohort(cohort.Id))
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        var cohortMentors = await _cohortMentorRepository.Get()
            .AsNoTracking()
            .Include(cm => cm.Instructor)
                .ThenInclude(i => i!.User)
            .Where(cm => cm.CohortId == cohort.Id && !cm.IsDeleted)
            .OrderByDescending(cm => cm.IsLead)
            .ThenBy(cm => cm.AssignedAt)
            .ToListAsync(cancellationToken);

        var mentorItems = new List<CohortMentorItemDto>();
        var seenInstructorIds = new HashSet<Guid>();

        if (cohort.LeadInstructor != null)
        {
            seenInstructorIds.Add(cohort.LeadInstructor.Id);
            mentorItems.Add(new CohortMentorItemDto
            {
                Id = cohort.LeadInstructor.Id,
                InstructorId = cohort.LeadInstructor.Id,
                UserId = cohort.LeadInstructor.UserId,
                FullName = cohort.LeadInstructor.Name,
                Email = cohort.LeadInstructor.User?.Email,
                Title = string.IsNullOrWhiteSpace(cohort.LeadInstructor.Title) ? "Lead Mentor" : cohort.LeadInstructor.Title,
                IsLead = true,
                AssignedAt = cohort.CreatedAt
            });
        }

        foreach (var cm in cohortMentors)
        {
            if (cm.Instructor == null || seenInstructorIds.Contains(cm.InstructorId))
            {
                continue;
            }
            seenInstructorIds.Add(cm.InstructorId);
            mentorItems.Add(new CohortMentorItemDto
            {
                Id = cm.Id,
                InstructorId = cm.InstructorId,
                UserId = cm.Instructor.UserId,
                FullName = cm.Instructor.Name,
                Email = cm.Instructor.User?.Email,
                Title = string.IsNullOrWhiteSpace(cm.Instructor.Title) ? "Faculty Mentor" : cm.Instructor.Title,
                IsLead = cm.IsLead,
                AssignedAt = cm.AssignedAt
            });
        }

        var pendingInvites = await _mentorInvitationRepository.Get()
            .AsNoTracking()
            .Where(mi => mi.CohortId == cohort.Id && !mi.IsDeleted && mi.Status == InvitationStatus.Pending)
            .OrderByDescending(mi => mi.CreatedAt)
            .ToListAsync(cancellationToken);

        var inviteItems = pendingInvites.Select(mi => new MentorInvitationDto
        {
            Id = mi.Id,
            Email = mi.Email,
            FullName = mi.FullName,
            Status = mi.ExpiresAt < DateTime.UtcNow ? "Expired" : "Pending",
            ActivationUrl = string.Empty,
            ExpiresAt = mi.ExpiresAt,
            CreatedAt = mi.CreatedAt
        }).ToList();

        return new CohortMentorsResponseDto
        {
            Mentors = mentorItems,
            Invitations = inviteItems
        };
    }
}
