using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteReports.Queries.GetStudentPerformanceReport;

public sealed record StudentPerformanceRowDto
{
    public string Id { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string RollNo { get; init; } = string.Empty;
    public string Batch { get; init; } = string.Empty;
    public int AverageScore { get; init; }
    public int AssignmentsSubmitted { get; init; }
    public int AssignmentsTotal { get; init; }
    public int LabCompletion { get; init; }
    public int LastActiveDays { get; init; }
    public string Band { get; init; } = "needs-attention";
}

public sealed record GetStudentPerformanceReportQuery : IRequest<ErrorOr<List<StudentPerformanceRowDto>>>;

public sealed class GetStudentPerformanceReportHandler(
    ILearnerRepository learners,
    IStudentInvitationRepository invitations,
    ILearnerSubmissionRepository submissions,
    IProgrammeCourseRepository programmeCourses,
    ICourseAssignmentRepository assignments,
    ICourseLabRepository labs,
    IUserRepository users,
    IUserRoleRepository userRoles,
    IInstructorBatchScope instructorBatchScope,
    UserContext userContext,
    IStringLocalizer localizer)
    : IRequestHandler<GetStudentPerformanceReportQuery, ErrorOr<List<StudentPerformanceRowDto>>>
{
    public async Task<ErrorOr<List<StudentPerformanceRowDto>>> Handle(
        GetStudentPerformanceReportQuery request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }
        var tenant = tenantResult.Value;

        if (!tenant.UniversityId.HasValue)
        {
            return new List<StudentPerformanceRowDto>();
        }

        var universityId = tenant.UniversityId.Value;
        var batchScope = await instructorBatchScope.ResolveAsync(universityId, cancellationToken);

        var learnersQuery = learners.Get()
            .AsNoTracking()
            .Include(l => l.User)
            .Include(l => l.Cohort)
            .Where(l => !l.IsDeleted && l.UniversityId == universityId);

        if (batchScope.IsBatchScoped)
        {
            learnersQuery = learnersQuery.Where(l => batchScope.AssignedLearnerIds.Contains(l.Id));
        }

        var universityLearners = await learnersQuery
            .OrderBy(l => l.FullName)
            .ToListAsync(cancellationToken);

        if (universityLearners.Count == 0)
        {
            return new List<StudentPerformanceRowDto>();
        }

        var rollNumbersByEmail = (await invitations.Get()
            .AsNoTracking()
            .Where(si => !si.IsDeleted && si.UniversityId == universityId && si.RollNumber != null)
            .Select(si => new { si.Email, si.RollNumber })
            .ToListAsync(cancellationToken))
            .GroupBy(x => x.Email, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First().RollNumber ?? "—", StringComparer.OrdinalIgnoreCase);

        var learnerIds = universityLearners.Select(l => l.Id).ToList();

        var allSubmissions = await submissions.Get()
            .AsNoTracking()
            .Where(s => !s.IsDeleted && learnerIds.Contains(s.LearnerId))
            .Select(s => new
            {
                s.LearnerId,
                s.WorkItemType,
                s.Score,
                s.MaxPoints,
                s.LastSubmittedAt
            })
            .ToListAsync(cancellationToken);

        var universityCourseIds = await programmeCourses.Get()
            .AsNoTracking()
            .Where(pc => !pc.IsDeleted && pc.Programme != null && pc.Programme.UniversityId == universityId &&
                (!batchScope.IsBatchScoped ||
                 (pc.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(pc.CohortId.Value)) ||
                 (!pc.CohortId.HasValue && batchScope.AssignedProgrammeIds.Contains(pc.ProgrammeId))))
            .Select(pc => pc.CourseId)
            .Distinct()
            .ToListAsync(cancellationToken);

        var totalAssignments = universityCourseIds.Count == 0
            ? 0
            : await assignments.Get()
                .AsNoTracking()
                .CountAsync(a => !a.IsDeleted && a.Module != null && universityCourseIds.Contains(a.Module.CourseId), cancellationToken);

        var totalLabs = universityCourseIds.Count == 0
            ? 0
            : await labs.Get()
                .AsNoTracking()
                .CountAsync(l => !l.IsDeleted && l.Module != null && universityCourseIds.Contains(l.Module.CourseId), cancellationToken);

        var submissionsByLearner = allSubmissions
            .GroupBy(s => s.LearnerId)
            .ToDictionary(g => g.Key, g => g.ToList());

        var now = DateTime.UtcNow;
        var rows = new List<StudentPerformanceRowDto>(universityLearners.Count);

        foreach (var l in universityLearners)
        {
            var email = l.User?.Email ?? string.Empty;
            var rollNo = !string.IsNullOrWhiteSpace(email) && rollNumbersByEmail.TryGetValue(email, out var rn)
                ? rn
                : "—";
            var batchName = l.Cohort?.Name ?? "General Pool";

            var learnerSubs = submissionsByLearner.GetValueOrDefault(l.Id) ?? [];
            var assignmentSubsCount = learnerSubs.Count(s => s.WorkItemType == SubmissionWorkItemType.Assignment);
            var labSubsCount = learnerSubs.Count(s => s.WorkItemType == SubmissionWorkItemType.Lab);

            var scoredSubs = learnerSubs.Where(s => s.Score.HasValue && s.MaxPoints > 0).ToList();
            var averageScore = scoredSubs.Count > 0
                ? (int)Math.Round(scoredSubs.Average(s => (double)s.Score!.Value / s.MaxPoints * 100.0))
                : 0;

            var labCompletion = totalLabs > 0
                ? Math.Min(100, (int)Math.Round((double)labSubsCount / totalLabs * 100.0))
                : 0;

            var lastActivity = learnerSubs
                .Where(s => s.LastSubmittedAt.HasValue)
                .Select(s => s.LastSubmittedAt!.Value)
                .DefaultIfEmpty(l.User?.UpdatedAt ?? l.CreatedAt)
                .Max();
            var lastActiveDays = Math.Max(0, (int)(now.Date - lastActivity.Date).TotalDays);

            var band = averageScore >= 85
                ? "excellent"
                : averageScore >= 60
                    ? "on-track"
                    : "needs-attention";

            rows.Add(new StudentPerformanceRowDto
            {
                Id = l.Id.ToString(),
                Name = !string.IsNullOrWhiteSpace(l.FullName) ? l.FullName : (email.Split('@')[0]),
                RollNo = rollNo,
                Batch = batchName,
                AverageScore = averageScore,
                AssignmentsSubmitted = assignmentSubsCount,
                AssignmentsTotal = totalAssignments,
                LabCompletion = labCompletion,
                LastActiveDays = lastActiveDays,
                Band = band,
            });
        }

        return rows;
    }
}
