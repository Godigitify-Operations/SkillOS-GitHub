using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Queries.GetPublicCohortBySlug;

public class GetPublicCohortBySlugHandler : IRequestHandler<GetPublicCohortBySlugQuery, ErrorOr<CohortDetailDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;

    public GetPublicCohortBySlugHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
    }

    public async Task<ErrorOr<CohortDetailDto>> Handle(
        GetPublicCohortBySlugQuery request,
        CancellationToken cancellationToken)
    {
        var slug = request.Slug.Trim().ToLowerInvariant();
        var cohort = await _cohortRepository.Get()
            .AsNoTracking()
            .Include(c => c.University)
            .Include(c => c.Programme)
            .Include(c => c.Course)
            .Include(c => c.LeadInstructor)
            .FirstOrDefaultAsync(c =>
                !c.IsDeleted &&
                c.CohortType == CohortType.Public &&
                c.Visibility != CohortVisibility.Private &&
                c.Slug != null &&
                c.Slug.ToLower() == slug,
                cancellationToken);

        if (cohort == null)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, "Public cohort not found.");
        }

        var enrolledCount = await _memberRepository.Get()
            .CountAsync(m => m.CohortId == cohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);

        return CohortMapper.ToDetailDto(cohort, enrolledCount, DateTime.UtcNow);
    }
}
