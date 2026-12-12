using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Submissions;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.InstituteSubmissions.Queries;

internal static class InstituteSubmissionAccess
{
    public static async Task<IQueryable<LearnerSubmission>?> ScopeSubmissionsAsync(
        IUserRepository users,
        ILearnerSubmissionRepository submissions,
        ICohortMentorRepository cohortMentors,
        Guid userId,
        CancellationToken ct)
    {
        var account = await users.Get()
            .Include(x => x.UserRoles)
            .FirstOrDefaultAsync(x => x.Id == userId && x.IsActive, ct);
        if (account == null) return null;

        var roles = account.UserRoles.Where(x => x.IsActive).Select(x => x.RoleId).ToList();
        var baseQuery = submissions.Get()
            .Where(x => x.IsActive && x.ProgrammeCourse != null && x.ProgrammeCourse.IsActive);

        if (roles.Contains(SystemRoles.Administrator))
            return baseQuery;

        if (roles.Contains(SystemRoles.InstituteAdmin) && account.UniversityId.HasValue)
            return baseQuery.Where(x => x.ProgrammeCourse!.Programme != null &&
                x.ProgrammeCourse.Programme.UniversityId == account.UniversityId.Value);

        if (roles.Contains(SystemRoles.Instructor))
        {
            var mentorCohorts = cohortMentors.Get()
                .Where(m => m.IsActive && m.Instructor != null && m.Instructor.IsActive && m.Instructor.UserId == userId)
                .Select(m => new { m.CohortId, m.Semester });

            return baseQuery.Where(x =>
                x.ProgrammeCourse!.CohortId.HasValue &&
                mentorCohorts.Any(mc => mc.CohortId == x.ProgrammeCourse.CohortId &&
                    (!mc.Semester.HasValue || mc.Semester == x.ProgrammeCourse.Semester)));
        }

        return null;
    }
}

public sealed class GetInstituteSubmissionsHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    UserContext user)
    : IRequestHandler<GetInstituteSubmissionsQuery, ErrorOr<PagedResult<InstituteSubmissionRowDto>>>
{
    public async Task<ErrorOr<PagedResult<InstituteSubmissionRowDto>>> Handle(GetInstituteSubmissionsQuery request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        if (request.CohortId.HasValue)
            scoped = scoped.Where(x => x.ProgrammeCourse!.CohortId == request.CohortId.Value);
        if (request.ProgrammeCourseId.HasValue)
            scoped = scoped.Where(x => x.ProgrammeCourseId == request.ProgrammeCourseId.Value);
        if (request.Status.HasValue)
            scoped = scoped.Where(x => x.Status == request.Status.Value);
        if (request.WorkItemType.HasValue)
            scoped = scoped.Where(x => x.WorkItemType == request.WorkItemType.Value);

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLowerInvariant();
            scoped = scoped.Where(x =>
                (x.Learner != null && x.Learner.User != null &&
                    ((x.Learner.User.UserName != null && x.Learner.User.UserName.ToLower().Contains(term)) ||
                     (x.Learner.User.Email != null && x.Learner.User.Email.ToLower().Contains(term)))) ||
                (x.CourseLab != null && (x.CourseLab.Title.ToLower().Contains(term) || x.CourseLab.LabCode.ToLower().Contains(term))) ||
                (x.CourseAssignment != null && (x.CourseAssignment.Title.ToLower().Contains(term) || x.CourseAssignment.AssignmentCode.ToLower().Contains(term))));
        }

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var total = await scoped.CountAsync(ct);

        var rows = await scoped
            .OrderBy(x => x.Status)
            .ThenByDescending(x => x.LastSubmittedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new InstituteSubmissionRowDto
            {
                SubmissionId = x.Id,
                LearnerId = x.LearnerId,
                LearnerName = x.Learner != null && x.Learner.User != null ? x.Learner.User.UserName ?? "Learner" : "Learner",
                LearnerEmail = x.Learner != null && x.Learner.User != null ? x.Learner.User.Email ?? string.Empty : string.Empty,
                ProgrammeCourseId = x.ProgrammeCourseId ?? Guid.Empty,
                CourseCode = x.ProgrammeCourse != null ? x.ProgrammeCourse.CourseCode : string.Empty,
                CourseTitle = x.ProgrammeCourse != null && x.ProgrammeCourse.Course != null ? x.ProgrammeCourse.Course.Title : string.Empty,
                BatchName = x.ProgrammeCourse != null && x.ProgrammeCourse.Cohort != null ? x.ProgrammeCourse.Cohort.Name : string.Empty,
                Semester = x.ProgrammeCourse != null ? x.ProgrammeCourse.Semester : 0,
                WorkItemCode = x.CourseLab != null ? x.CourseLab.LabCode : (x.CourseAssignment != null ? x.CourseAssignment.AssignmentCode : string.Empty),
                WorkItemTitle = x.CourseLab != null ? x.CourseLab.Title : (x.CourseAssignment != null ? x.CourseAssignment.Title : string.Empty),
                WorkItemType = x.WorkItemType.ToString(),
                Status = x.Status.ToString(),
                AttemptCount = x.LatestAttemptNumber,
                LastSubmittedAt = x.LastSubmittedAt,
                Score = x.Score,
                MaxPoints = x.MaxPoints,
                GradedAt = x.GradedAt,
            })
            .ToListAsync(ct);

        return new PagedResult<InstituteSubmissionRowDto>
        {
            Items = rows,
            TotalCount = total,
            Page = page,
            PageSize = pageSize,
        };
    }
}

public sealed class GetInstituteSubmissionDetailHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    UserContext user,
    IBlobStorageService storage,
    AppConfiguration config)
    : IRequestHandler<GetInstituteSubmissionDetailQuery, ErrorOr<InstituteSubmissionDetailDto>>
{
    public async Task<ErrorOr<InstituteSubmissionDetailDto>> Handle(GetInstituteSubmissionDetailQuery request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        var sub = await scoped
            .Include(x => x.Learner!).ThenInclude(l => l.User)
            .Include(x => x.ProgrammeCourse!).ThenInclude(pc => pc.Course)
            .Include(x => x.ProgrammeCourse!).ThenInclude(pc => pc.Cohort)
            .Include(x => x.CourseLab)
            .Include(x => x.CourseAssignment)
            .Include(x => x.Attempts.Where(a => a.IsActive).OrderByDescending(a => a.AttemptNumber))
            .FirstOrDefaultAsync(x => x.Id == request.SubmissionId, ct);

        if (sub == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        return new InstituteSubmissionDetailDto
        {
            Summary = new InstituteSubmissionRowDto
            {
                SubmissionId = sub.Id,
                LearnerId = sub.LearnerId,
                LearnerName = sub.Learner?.User?.UserName ?? "Learner",
                LearnerEmail = sub.Learner?.User?.Email ?? string.Empty,
                ProgrammeCourseId = sub.ProgrammeCourseId ?? Guid.Empty,
                CourseCode = sub.ProgrammeCourse?.CourseCode ?? string.Empty,
                CourseTitle = sub.ProgrammeCourse?.Course?.Title ?? string.Empty,
                BatchName = sub.ProgrammeCourse?.Cohort?.Name ?? string.Empty,
                Semester = sub.ProgrammeCourse?.Semester ?? 0,
                WorkItemCode = sub.CourseLab?.LabCode ?? sub.CourseAssignment?.AssignmentCode ?? string.Empty,
                WorkItemTitle = sub.CourseLab?.Title ?? sub.CourseAssignment?.Title ?? string.Empty,
                WorkItemType = sub.WorkItemType.ToString(),
                Status = sub.Status.ToString(),
                AttemptCount = sub.LatestAttemptNumber,
                LastSubmittedAt = sub.LastSubmittedAt,
                Score = sub.Score,
                MaxPoints = sub.MaxPoints,
                GradedAt = sub.GradedAt,
            },
            FeedbackText = sub.FeedbackText,
            Attempts = sub.Attempts.Select(a => new InstituteSubmissionAttemptDto
            {
                AttemptId = a.Id,
                AttemptNumber = a.AttemptNumber,
                Kind = a.Kind.ToString(),
                SubmittedAt = a.SubmittedAt,
                IsLate = a.IsLate,
                FileName = a.FileName,
                FileSizeBytes = a.FileSizeBytes,
                DownloadUrl = !string.IsNullOrWhiteSpace(a.FileBlobKey) && storage.IsConfigured
                    ? storage.GenerateReadSasUrl(config.Storage.PrivateContainer, a.FileBlobKey, a.FileName).Url.ToString()
                    : null,
                ExternalUrl = a.ExternalUrl,
                Language = a.Language,
                SourceCode = a.SourceCode,
                TestsPassed = a.TestsPassed,
                TestsTotal = a.TestsTotal,
                AutoScore = a.AutoScore,
                IsCountedForGrade = a.IsCountedForGrade,
            }).ToList(),
        };
    }
}
