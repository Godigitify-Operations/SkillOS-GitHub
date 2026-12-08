using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohorts;

public class GetCohortsHandler : IRequestHandler<GetCohortsQuery, ErrorOr<CohortListResponseDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;

    public GetCohortsHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
    }

    public async Task<ErrorOr<CohortListResponseDto>> Handle(
        GetCohortsQuery request,
        CancellationToken cancellationToken)
    {
        var query = _cohortRepository.Get()
            .AsNoTracking()
            .Include(c => c.University)
            .Include(c => c.Programme)
            .Include(c => c.Course)
            .Include(c => c.LeadInstructor)
            .Where(c => !c.IsDeleted);

        var allCohorts = await query
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync(cancellationToken);

        var cohortIds = allCohorts.Select(c => c.Id).ToList();

        var activeCounts = cohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _memberRepository.Get()
                .AsNoTracking()
                .Where(m => !m.IsDeleted && m.Status == CohortMemberStatus.Active && cohortIds.Contains(m.CohortId))
                .GroupBy(m => m.CohortId)
                .Select(g => new { CohortId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.CohortId, x => x.Count, cancellationToken);

        var summary = new CohortSummaryDto
        {
            TotalBatches = allCohorts.Count,
            TotalStudents = activeCounts.Values.Sum(),
            AssignedFaculty = allCohorts
                .Where(c => c.LeadInstructorId.HasValue)
                .Select(c => c.LeadInstructorId!.Value)
                .Distinct()
                .Count(),
            ActiveSemesters = allCohorts
                .Where(c => c.CurrentSemester.HasValue && c.Status != CohortStatus.Cancelled)
                .Select(c => c.CurrentSemester!.Value)
                .Distinct()
                .Count(),
        };

        IEnumerable<SkillOS.Domain.Universities.Cohort> filtered = allCohorts;

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLowerInvariant();
            filtered = filtered.Where(c =>
                c.Name.ToLowerInvariant().Contains(s) ||
                c.Code.ToLowerInvariant().Contains(s) ||
                (c.Programme?.Name.ToLowerInvariant().Contains(s) ?? false) ||
                (c.University?.Name.ToLowerInvariant().Contains(s) ?? false) ||
                (c.Course?.Name.ToLowerInvariant().Contains(s) ?? false));
        }

        if (request.CohortType.HasValue)
            filtered = filtered.Where(c => c.CohortType == request.CohortType.Value);

        if (request.ProgrammeId.HasValue)
            filtered = filtered.Where(c => c.ProgrammeId == request.ProgrammeId.Value);

        if (request.Semester.HasValue)
            filtered = filtered.Where(c => c.CurrentSemester == request.Semester.Value);

        if (request.Status.HasValue)
            filtered = filtered.Where(c => c.Status == request.Status.Value);

        var filteredList = filtered.ToList();
        var totalCount = filteredList.Count;
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var utcNow = DateTime.UtcNow;

        var items = filteredList
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(c => CohortMapper.ToListItemDto(c, activeCounts.GetValueOrDefault(c.Id, 0), utcNow))
            .ToList();

        return new CohortListResponseDto
        {
            Summary = summary,
            Items = items,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
        };
    }
}
