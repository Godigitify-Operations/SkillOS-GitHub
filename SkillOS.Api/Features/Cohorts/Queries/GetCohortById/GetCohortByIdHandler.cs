using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortById;

public class GetCohortByIdHandler : IRequestHandler<GetCohortByIdQuery, ErrorOr<CohortDetailDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public GetCohortByIdHandler(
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

    public async Task<ErrorOr<CohortDetailDto>> Handle(
        GetCohortByIdQuery request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveScopedUniversityIdAsync(PermissionType.View, cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;

        var cohort = await _cohortRepository.Get()
            .AsNoTracking()
            .Include(c => c.University)
            .Include(c => c.Programme)
            .Include(c => c.Course)
            .Include(c => c.LeadInstructor)
            .FirstOrDefaultAsync(c => c.Id == request.Id && !c.IsDeleted, cancellationToken);

        if (cohort == null || (scopedUniversityId.HasValue && cohort.UniversityId != scopedUniversityId.Value))
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        var enrolledCount = await _memberRepository.Get()
            .CountAsync(m => m.CohortId == cohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);

        return CohortMapper.ToDetailDto(cohort, enrolledCount, DateTime.UtcNow);
    }
}
