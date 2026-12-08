using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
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
    private readonly IStringLocalizer _localizer;

    public GetPublicCohortBySlugHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _localizer = localizer;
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
                c.Status != CohortStatus.Draft &&
                c.Status != CohortStatus.Cancelled &&
                c.Slug != null &&
                c.Slug.ToLower() == slug,
                cancellationToken);

        if (cohort == null)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        var enrolledCount = await _memberRepository.Get()
            .CountAsync(m => m.CohortId == cohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);

        var dto = CohortMapper.ToDetailDto(cohort, enrolledCount, DateTime.UtcNow);
        dto.LiveSessionLink = null;
        dto.CommunityLink = null;
        return dto;
    }
}
