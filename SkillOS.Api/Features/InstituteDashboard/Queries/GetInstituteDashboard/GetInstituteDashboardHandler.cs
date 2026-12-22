using System.Globalization;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Api.Features.InstituteDashboard.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteDashboard.Queries.GetInstituteDashboard;

public sealed class GetInstituteDashboardHandler
    : IRequestHandler<GetInstituteDashboardQuery, ErrorOr<InstituteDashboardDto>>
{
    private readonly ICohortTenantScope _tenantScope;
    private readonly ILearnerRepository _learners;
    private readonly ICohortRepository _cohorts;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly ICourseLabRepository _labs;
    private readonly ICourseAssignmentRepository _assignments;
    private readonly IInstituteContestRepository _contests;

    public GetInstituteDashboardHandler(
        ICohortTenantScope tenantScope,
        ILearnerRepository learners,
        ICohortRepository cohorts,
        IProgrammeCourseRepository programmeCourses,
        ICourseLabRepository labs,
        ICourseAssignmentRepository assignments,
        IInstituteContestRepository contests)
    {
        _tenantScope = tenantScope;
        _learners = learners;
        _cohorts = cohorts;
        _programmeCourses = programmeCourses;
        _labs = labs;
        _assignments = assignments;
        _contests = contests;
    }

    public async Task<ErrorOr<InstituteDashboardDto>> Handle(
        GetInstituteDashboardQuery request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }

        var universityId = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(universityId, cancellationToken);

        // 1. Enrollment Trend (cumulative enrolled students at end of each of the last 6 months)
        var now = DateTime.UtcNow;
        var windowStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc).AddMonths(-5);

        var learnersQuery = _learners.Get()
            .AsNoTracking()
            .Where(l => !l.IsDeleted && l.UniversityId == universityId);

        if (batchScope.IsBatchScoped)
        {
            learnersQuery = learnersQuery.Where(l => batchScope.AssignedLearnerIds.Contains(l.Id));
        }

        var baselineCount = await learnersQuery
            .CountAsync(l => l.CreatedAt < windowStart, cancellationToken);

        var monthlyAdditions = await learnersQuery
            .Where(l => l.CreatedAt >= windowStart)
            .GroupBy(l => new { l.CreatedAt.Year, l.CreatedAt.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var additionsLookup = monthlyAdditions.ToDictionary(
            x => (x.Year, x.Month),
            x => x.Count);

        var enrollmentTrend = new List<InstituteEnrollmentPointDto>(6);
        var runningTotal = baselineCount;
        for (var i = 0; i < 6; i++)
        {
            var monthDate = windowStart.AddMonths(i);
            runningTotal += additionsLookup.GetValueOrDefault((monthDate.Year, monthDate.Month), 0);
            enrollmentTrend.Add(new InstituteEnrollmentPointDto(
                Month: monthDate.ToString("MMM", CultureInfo.InvariantCulture),
                Value: runningTotal));
        }

        // 2. Content Totals (server-side counts scoped to the institute)
        var universityCourseIdsQuery = _programmeCourses.Get()
            .AsNoTracking()
            .Where(pc =>
                !pc.IsDeleted &&
                pc.IsActive &&
                pc.Course != null &&
                !pc.Course.IsDeleted &&
                pc.Programme != null &&
                !pc.Programme.IsDeleted &&
                pc.Programme.UniversityId == universityId &&
                (!batchScope.IsBatchScoped ||
                 (pc.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(pc.CohortId.Value)) ||
                 (!pc.CohortId.HasValue && batchScope.AssignedProgrammeIds.Contains(pc.ProgrammeId))))
            .Select(pc => pc.CourseId)
            .Distinct();

        var coursesCount = await universityCourseIdsQuery.CountAsync(cancellationToken);

        var labsCount = await _labs.Get()
            .AsNoTracking()
            .CountAsync(lab =>
                !lab.IsDeleted &&
                lab.Module != null &&
                !lab.Module.IsDeleted &&
                lab.Module.IsActive &&
                universityCourseIdsQuery.Contains(lab.Module.CourseId),
                cancellationToken);

        var assignmentsCount = await _assignments.Get()
            .AsNoTracking()
            .CountAsync(a =>
                !a.IsDeleted &&
                a.IsActive &&
                a.Module != null &&
                !a.Module.IsDeleted &&
                a.Module.IsActive &&
                universityCourseIdsQuery.Contains(a.Module.CourseId),
                cancellationToken);

        var contestQuery = _contests.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted && c.UniversityId == universityId &&
                (!batchScope.IsBatchScoped ||
                 !c.Cohorts.Any(cc => !cc.IsDeleted) ||
                 c.Cohorts.Any(cc => !cc.IsDeleted && batchScope.AssignedCohortIds.Contains(cc.CohortId))));

        var contestsCount = await contestQuery.CountAsync(cancellationToken);
        var problemsCount = await contestQuery
            .Select(c => c.Problems.Count(p => !p.IsDeleted))
            .SumAsync(cancellationToken);

        var contentTotals = new InstituteContentTotalsDto(
            CoursesCount: coursesCount,
            LabsCount: labsCount,
            AssignmentsCount: assignmentsCount,
            ProblemsCount: problemsCount,
            ContestsCount: contestsCount);

        // 3. Recent Activity (latest 5 items across cohorts, learners, courses, contests)
        var recentBatches = await _cohorts.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted && c.UniversityId == universityId &&
                (!batchScope.IsBatchScoped || batchScope.AssignedCohortIds.Contains(c.Id)))
            .OrderByDescending(c => c.CreatedAt)
            .Take(5)
            .Select(c => new { c.Id, c.Name, c.CreatedAt })
            .ToListAsync(cancellationToken);

        var recentLearners = await learnersQuery
            .OrderByDescending(l => l.CreatedAt)
            .Take(5)
            .Select(l => new
            {
                l.Id,
                l.FullName,
                Email = l.User != null ? l.User.Email : null,
                l.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        var recentContests = await contestQuery
            .OrderByDescending(c => c.CreatedAt)
            .Take(5)
            .Select(c => new { c.Id, c.Title, c.CreatedAt })
            .ToListAsync(cancellationToken);

        var recentCourses = await _programmeCourses.Get()
            .AsNoTracking()
            .Where(pc =>
                !pc.IsDeleted &&
                pc.IsActive &&
                pc.Course != null &&
                !pc.Course.IsDeleted &&
                pc.Programme != null &&
                !pc.Programme.IsDeleted &&
                pc.Programme.UniversityId == universityId &&
                (!batchScope.IsBatchScoped ||
                 (pc.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(pc.CohortId.Value)) ||
                 (!pc.CohortId.HasValue && batchScope.AssignedProgrammeIds.Contains(pc.ProgrammeId))))
            .OrderByDescending(pc => pc.CreatedAt)
            .Take(5)
            .Select(pc => new { pc.Id, Title = pc.Course!.Title, pc.CreatedAt })
            .ToListAsync(cancellationToken);

        var recentActivity = recentBatches
            .Select(b => (
                SortAt: b.CreatedAt,
                Item: new InstituteActivityItemDto(
                    Id: $"batch-{b.Id}",
                    Title: $"Batch \"{b.Name}\" created",
                    OccurredAtIso: b.CreatedAt.ToString("O", CultureInfo.InvariantCulture),
                    Icon: "batch")))
            .Concat(recentLearners.Select(l =>
            {
                var name = !string.IsNullOrWhiteSpace(l.FullName)
                    ? l.FullName.Trim()
                    : (!string.IsNullOrWhiteSpace(l.Email) ? l.Email.Trim() : "Student");
                return (
                    SortAt: l.CreatedAt,
                    Item: new InstituteActivityItemDto(
                        Id: $"student-{l.Id}",
                        Title: $"{name} enrolled",
                        OccurredAtIso: l.CreatedAt.ToString("O", CultureInfo.InvariantCulture),
                        Icon: "student"));
            }))
            .Concat(recentContests.Select(c => (
                SortAt: c.CreatedAt,
                Item: new InstituteActivityItemDto(
                    Id: $"contest-{c.Id}",
                    Title: $"Contest \"{c.Title}\" created",
                    OccurredAtIso: c.CreatedAt.ToString("O", CultureInfo.InvariantCulture),
                    Icon: "problem"))))
            .Concat(recentCourses.Select(c => (
                SortAt: c.CreatedAt,
                Item: new InstituteActivityItemDto(
                    Id: $"course-{c.Id}",
                    Title: $"Course \"{c.Title}\" added",
                    OccurredAtIso: c.CreatedAt.ToString("O", CultureInfo.InvariantCulture),
                    Icon: "lab"))))
            .OrderByDescending(x => x.SortAt)
            .Take(5)
            .Select(x => x.Item)
            .ToList();

        return new InstituteDashboardDto(
            EnrollmentTrend: enrollmentTrend,
            RecentActivity: recentActivity,
            ContentTotals: contentTotals);
    }
}
