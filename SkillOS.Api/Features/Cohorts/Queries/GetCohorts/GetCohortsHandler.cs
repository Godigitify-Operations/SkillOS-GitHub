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
    private readonly ICohortTenantScope _tenantScope;

    public GetCohortsHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        ICohortTenantScope tenantScope)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _tenantScope = tenantScope;
    }

    public async Task<ErrorOr<CohortListResponseDto>> Handle(
        GetCohortsQuery request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveScopedUniversityIdAsync(PermissionType.View, cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;

        var baseQuery = _cohortRepository.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted && (!scopedUniversityId.HasValue || c.UniversityId == scopedUniversityId.Value));

        var totalBatches = await baseQuery.CountAsync(cancellationToken);
        var totalStudents = await _memberRepository.Get()
            .AsNoTracking()
            .Where(m => !m.IsDeleted &&
                m.Status == CohortMemberStatus.Active &&
                m.Cohort != null &&
                !m.Cohort.IsDeleted &&
                (!scopedUniversityId.HasValue || m.Cohort.UniversityId == scopedUniversityId.Value))
            .CountAsync(cancellationToken);
        var assignedFaculty = await baseQuery
            .Where(c => c.LeadInstructorId.HasValue)
            .Select(c => c.LeadInstructorId!.Value)
            .Distinct()
            .CountAsync(cancellationToken);
        var activeSemesters = await baseQuery
            .Where(c => c.CurrentSemester.HasValue && c.Status != CohortStatus.Cancelled)
            .Select(c => c.CurrentSemester!.Value)
            .Distinct()
            .CountAsync(cancellationToken);

        var summary = new CohortSummaryDto
        {
            TotalBatches = totalBatches,
            TotalStudents = totalStudents,
            AssignedFaculty = assignedFaculty,
            ActiveSemesters = activeSemesters,
        };

        var filteredQuery = baseQuery
            .Include(c => c.University)
            .Include(c => c.Programme)
            .Include(c => c.Course)
            .Include(c => c.LeadInstructor)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var pattern = $"%{request.Search.Trim()}%";
            filteredQuery = filteredQuery.Where(c =>
                EF.Functions.ILike(c.Name, pattern) ||
                EF.Functions.ILike(c.Code, pattern) ||
                (c.Programme != null && (EF.Functions.ILike(c.Programme.Name, pattern) || (c.Programme.Code != null && EF.Functions.ILike(c.Programme.Code, pattern)))) ||
                (c.University != null && EF.Functions.ILike(c.University.Name, pattern)) ||
                (c.Course != null && EF.Functions.ILike(c.Course.Name, pattern)));
        }

        if (request.CohortType.HasValue)
            filteredQuery = filteredQuery.Where(c => c.CohortType == request.CohortType.Value);

        if (request.ProgrammeId.HasValue)
            filteredQuery = filteredQuery.Where(c => c.ProgrammeId == request.ProgrammeId.Value);

        if (request.Semester.HasValue)
            filteredQuery = filteredQuery.Where(c => c.CurrentSemester == request.Semester.Value);

        if (request.Status.HasValue)
            filteredQuery = filteredQuery.Where(c => c.Status == request.Status.Value);

        if (!string.IsNullOrWhiteSpace(request.Name))
        {
            var namePattern = $"%{request.Name.Trim()}%";
            filteredQuery = filteredQuery.Where(c =>
                EF.Functions.ILike(c.Name, namePattern) ||
                EF.Functions.ILike(c.Code, namePattern) ||
                (c.Programme != null && (EF.Functions.ILike(c.Programme.Name, namePattern) || (c.Programme.Code != null && EF.Functions.ILike(c.Programme.Code, namePattern)))) ||
                (c.Course != null && EF.Functions.ILike(c.Course.Name, namePattern)));
        }

        if (request.MinStudents.HasValue)
        {
            var min = request.MinStudents.Value;
            filteredQuery = filteredQuery.Where(c =>
                _memberRepository.Get().Count(m => !m.IsDeleted && m.Status == CohortMemberStatus.Active && m.CohortId == c.Id) >= min);
        }

        if (request.MaxStudents.HasValue)
        {
            var max = request.MaxStudents.Value;
            filteredQuery = filteredQuery.Where(c =>
                _memberRepository.Get().Count(m => !m.IsDeleted && m.Status == CohortMemberStatus.Active && m.CohortId == c.Id) <= max);
        }

        if (!string.IsNullOrWhiteSpace(request.Mentor))
        {
            var mentorPattern = $"%{request.Mentor.Trim()}%";
            filteredQuery = filteredQuery.Where(c =>
                c.LeadInstructor != null && EF.Functions.ILike(c.LeadInstructor.FullName, mentorPattern));
        }

        if (!string.IsNullOrWhiteSpace(request.Course))
        {
            var coursePattern = $"%{request.Course.Trim()}%";
            filteredQuery = filteredQuery.Where(c =>
                c.Course != null && EF.Functions.ILike(c.Course.Name, coursePattern));
        }

        if (request.CreatedFrom.HasValue)
        {
            var fromUtc = DateTime.SpecifyKind(request.CreatedFrom.Value.Date, DateTimeKind.Utc);
            filteredQuery = filteredQuery.Where(c => c.CreatedAt >= fromUtc);
        }

        if (request.CreatedTo.HasValue)
        {
            var toExclusiveUtc = DateTime.SpecifyKind(request.CreatedTo.Value.Date.AddDays(1), DateTimeKind.Utc);
            filteredQuery = filteredQuery.Where(c => c.CreatedAt < toExclusiveUtc);
        }

        var totalCount = await filteredQuery.CountAsync(cancellationToken);
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var utcNow = DateTime.UtcNow;

        var pagedCohorts = await filteredQuery
            .OrderByDescending(c => c.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var pagedCohortIds = pagedCohorts.Select(c => c.Id).ToList();

        var activeCounts = pagedCohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _memberRepository.Get()
                .AsNoTracking()
                .Where(m => !m.IsDeleted && m.Status == CohortMemberStatus.Active && pagedCohortIds.Contains(m.CohortId))
                .GroupBy(m => m.CohortId)
                .Select(g => new { CohortId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.CohortId, x => x.Count, cancellationToken);

        var items = pagedCohorts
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
