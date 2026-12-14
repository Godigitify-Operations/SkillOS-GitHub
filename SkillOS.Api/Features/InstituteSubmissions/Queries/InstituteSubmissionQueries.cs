using System.Linq.Expressions;
using ErrorOr;
using Ganss.Xss;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Api.Features.LearnerSubmissions;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Submissions;
using SkillOS.Persistance;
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

    public static async Task<bool> HasEditPermissionAsync(
        ApplicationDbContext dbContext,
        Guid userId,
        CancellationToken ct)
    {
        const int menuId = (int)MenuTypes.InstituteSubmissions;

        var overridesPerRow = await dbContext.UserPermissions
            .Where(up => up.UserId == userId && up.MenuId == menuId && !up.IsDeleted)
            .Select(up => up.OverWritePermissions)
            .ToListAsync(ct);

        var matching = overridesPerRow
            .SelectMany(o => o)
            .Where(op => op.Permission == PermissionType.Edit)
            .Select(op => op.IsGranted)
            .ToList();

        if (matching.Contains(PermissionStatus.Denied))
            return false;
        if (matching.Contains(PermissionStatus.Granted))
            return true;

        return await dbContext.RolePermissions
            .Where(rp => !rp.IsDeleted
                && rp.MenuId == menuId
                && rp.Permissions.Contains(PermissionType.Edit)
                && dbContext.UserRoles.Any(ur =>
                    ur.UserId == userId
                    && ur.RoleId == rp.RoleId
                    && !ur.IsDeleted))
            .AnyAsync(ct);
    }

    public static IQueryable<LearnerSubmission> ApplyScopeFilters(
        IQueryable<LearnerSubmission> query,
        Guid? cohortId,
        Guid? programmeCourseId,
        string? search)
    {
        if (cohortId.HasValue)
            query = query.Where(x => x.ProgrammeCourse!.CohortId == cohortId.Value);
        if (programmeCourseId.HasValue)
            query = query.Where(x => x.ProgrammeCourseId == programmeCourseId.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var trimmed = search.Trim();
            var term = trimmed.ToLowerInvariant();
            var isGuid = Guid.TryParse(trimmed, out var submissionGuid);

            query = query.Where(x =>
                (isGuid && x.Id == submissionGuid) ||
                (x.Learner != null && x.Learner.User != null &&
                    ((x.Learner.User.UserName != null && x.Learner.User.UserName.ToLower().Contains(term)) ||
                     (x.Learner.User.Email != null && x.Learner.User.Email.ToLower().Contains(term)))) ||
                (x.CourseLab != null && (x.CourseLab.Title.ToLower().Contains(term) || x.CourseLab.LabCode.ToLower().Contains(term))) ||
                (x.CourseAssignment != null && (x.CourseAssignment.Title.ToLower().Contains(term) || x.CourseAssignment.AssignmentCode.ToLower().Contains(term))) ||
                (x.ProgrammeCourse != null &&
                    (x.ProgrammeCourse.CourseCode.ToLower().Contains(term) ||
                     (x.ProgrammeCourse.Course != null && x.ProgrammeCourse.Course.Title.ToLower().Contains(term)))));
        }

        return query;
    }

    public static IOrderedQueryable<LearnerSubmission> ApplySort(
        IQueryable<LearnerSubmission> query,
        string? sortBy,
        string? sortDirection)
    {
        var asc = string.Equals(sortDirection, "asc", StringComparison.OrdinalIgnoreCase);
        // Only lastSubmittedAt is supported; deterministic tie-breaker on Id.
        return asc
            ? query.OrderBy(x => x.LastSubmittedAt).ThenBy(x => x.Id)
            : query.OrderByDescending(x => x.LastSubmittedAt).ThenByDescending(x => x.Id);
    }

    public static readonly Expression<Func<LearnerSubmission, InstituteSubmissionRowDto>> RowProjection = x => new InstituteSubmissionRowDto
    {
        SubmissionId = x.Id,
        LearnerId = x.LearnerId,
        LearnerName = x.Learner != null && x.Learner.User != null ? x.Learner.User.UserName ?? "Learner" : "Learner",
        LearnerEmail = x.Learner != null && x.Learner.User != null ? x.Learner.User.Email ?? string.Empty : string.Empty,
        CohortId = x.ProgrammeCourse != null ? x.ProgrammeCourse.CohortId : null,
        ProgrammeCourseId = x.ProgrammeCourseId ?? Guid.Empty,
        CourseCode = x.ProgrammeCourse != null ? x.ProgrammeCourse.CourseCode : string.Empty,
        CourseTitle = x.ProgrammeCourse != null && x.ProgrammeCourse.Course != null ? x.ProgrammeCourse.Course.Title : string.Empty,
        BatchName = x.ProgrammeCourse != null && x.ProgrammeCourse.Cohort != null ? x.ProgrammeCourse.Cohort.Name : string.Empty,
        Semester = x.ProgrammeCourse != null ? x.ProgrammeCourse.Semester : 0,
        WorkItemId = x.CourseLabId ?? x.CourseAssignmentId ?? Guid.Empty,
        WorkItemCode = x.CourseLab != null ? x.CourseLab.LabCode : (x.CourseAssignment != null ? x.CourseAssignment.AssignmentCode : string.Empty),
        WorkItemTitle = x.CourseLab != null ? x.CourseLab.Title : (x.CourseAssignment != null ? x.CourseAssignment.Title : string.Empty),
        WorkItemType = x.WorkItemType.ToString(),
        Status = x.Status.ToString(),
        AttemptCount = x.LatestAttemptNumber,
        CountedAttemptId = x.Attempts
            .Where(a => a.IsActive && a.IsCountedForGrade)
            .Select(a => (Guid?)a.Id)
            .FirstOrDefault(),
        IsLate = x.Attempts
            .Where(a => a.IsActive && a.IsCountedForGrade)
            .Select(a => a.IsLate)
            .FirstOrDefault(),
        LastSubmittedAt = x.LastSubmittedAt,
        Score = x.Score,
        MaxPoints = x.MaxPoints,
        GradedAt = x.GradedAt,
        GradedByName = x.GradedByUser != null ? x.GradedByUser.UserName : null,
    };

    public static bool TryNormalizeHttpUrl(string? raw, out string? normalized)
    {
        normalized = null;
        if (string.IsNullOrWhiteSpace(raw)) return false;
        var trimmed = raw.Trim();
        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri)) return false;
        if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) return false;
        normalized = uri.ToString();
        return true;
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

        scoped = InstituteSubmissionAccess.ApplyScopeFilters(scoped, request.CohortId, request.ProgrammeCourseId, request.Search);

        if (request.Status.HasValue)
            scoped = scoped.Where(x => x.Status == request.Status.Value);
        if (request.WorkItemType.HasValue)
            scoped = scoped.Where(x => x.WorkItemType == request.WorkItemType.Value);

        if (!string.IsNullOrWhiteSpace(request.StudentSearch))
        {
            var term = request.StudentSearch.Trim().ToLowerInvariant();
            scoped = scoped.Where(x =>
                x.Learner != null && x.Learner.User != null &&
                ((x.Learner.User.UserName != null && x.Learner.User.UserName.ToLower().Contains(term)) ||
                 (x.Learner.User.Email != null && x.Learner.User.Email.ToLower().Contains(term))));
        }

        if (!string.IsNullOrWhiteSpace(request.WorkItemSearch))
        {
            var term = request.WorkItemSearch.Trim().ToLowerInvariant();
            scoped = scoped.Where(x =>
                (x.CourseLab != null && (x.CourseLab.Title.ToLower().Contains(term) || x.CourseLab.LabCode.ToLower().Contains(term))) ||
                (x.CourseAssignment != null && (x.CourseAssignment.Title.ToLower().Contains(term) || x.CourseAssignment.AssignmentCode.ToLower().Contains(term))));
        }

        if (request.SubmittedFrom.HasValue)
            scoped = scoped.Where(x => x.LastSubmittedAt.HasValue && x.LastSubmittedAt.Value >= request.SubmittedFrom.Value);
        if (request.SubmittedTo.HasValue)
            scoped = scoped.Where(x => x.LastSubmittedAt.HasValue && x.LastSubmittedAt.Value <= request.SubmittedTo.Value);

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var total = await scoped.CountAsync(ct);

        var rows = await InstituteSubmissionAccess.ApplySort(scoped, request.SortBy, request.SortDirection)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(InstituteSubmissionAccess.RowProjection)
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

public sealed class GetInstituteSubmissionsSummaryHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    UserContext user)
    : IRequestHandler<GetInstituteSubmissionsSummaryQuery, ErrorOr<InstituteSubmissionSummaryDto>>
{
    public async Task<ErrorOr<InstituteSubmissionSummaryDto>> Handle(GetInstituteSubmissionsSummaryQuery request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        scoped = InstituteSubmissionAccess.ApplyScopeFilters(scoped, request.CohortId, request.ProgrammeCourseId, request.Search);

        var summary = await scoped
            .GroupBy(_ => 1)
            .Select(g => new InstituteSubmissionSummaryDto
            {
                Total = g.Count(),
                NeedsGrading = g.Count(x => x.Status == LearnerSubmissionStatus.Submitted),
                Graded = g.Count(x => x.Status == LearnerSubmissionStatus.Graded),
                Labs = g.Count(x => x.WorkItemType == SubmissionWorkItemType.Lab),
                Assignments = g.Count(x => x.WorkItemType == SubmissionWorkItemType.Assignment),
            })
            .FirstOrDefaultAsync(ct);

        return summary ?? new InstituteSubmissionSummaryDto();
    }
}

public sealed class GetInstituteSubmissionFiltersHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    UserContext user)
    : IRequestHandler<GetInstituteSubmissionFiltersQuery, ErrorOr<PagedResult<InstituteSubmissionFilterOptionDto>>>
{
    public async Task<ErrorOr<PagedResult<InstituteSubmissionFilterOptionDto>>> Handle(GetInstituteSubmissionFiltersQuery request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var search = string.IsNullOrWhiteSpace(request.Search) ? null : request.Search.Trim().ToLowerInvariant();

        IQueryable<InstituteSubmissionFilterOptionDto> optionsQuery;

        if (string.Equals(request.Kind, "cohort", StringComparison.OrdinalIgnoreCase))
        {
            optionsQuery = scoped
                .Where(x => x.ProgrammeCourse != null && x.ProgrammeCourse.CohortId.HasValue && x.ProgrammeCourse.Cohort != null)
                .Select(x => new InstituteSubmissionFilterOptionDto
                {
                    Id = x.ProgrammeCourse!.CohortId!.Value,
                    Label = x.ProgrammeCourse.Cohort!.Name,
                })
                .Distinct();
        }
        else if (string.Equals(request.Kind, "programmeCourse", StringComparison.OrdinalIgnoreCase))
        {
            if (request.CohortId.HasValue)
                scoped = scoped.Where(x => x.ProgrammeCourse != null && x.ProgrammeCourse.CohortId == request.CohortId.Value);

            optionsQuery = scoped
                .Where(x => x.ProgrammeCourseId.HasValue && x.ProgrammeCourse != null)
                .Select(x => new InstituteSubmissionFilterOptionDto
                {
                    Id = x.ProgrammeCourseId!.Value,
                    Label = x.ProgrammeCourse!.Course != null
                        ? x.ProgrammeCourse.CourseCode + " · " + x.ProgrammeCourse.Course.Title
                        : x.ProgrammeCourse.CourseCode,
                })
                .Distinct();
        }
        else
        {
            return Error.Validation(ErrorCodes.Validation.InvalidFormat, "Unsupported filter kind. Use 'cohort' or 'programmeCourse'.");
        }

        if (search != null)
            optionsQuery = optionsQuery.Where(x => x.Label.ToLower().Contains(search));

        var total = await optionsQuery.CountAsync(ct);
        var items = await optionsQuery
            .OrderBy(x => x.Label)
            .ThenBy(x => x.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return new PagedResult<InstituteSubmissionFilterOptionDto>
        {
            Items = items,
            TotalCount = total,
            Page = page,
            PageSize = pageSize,
        };
    }
}

public sealed class GetNextInstituteSubmissionHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    UserContext user)
    : IRequestHandler<GetNextInstituteSubmissionQuery, ErrorOr<InstituteNextSubmissionDto>>
{
    public async Task<ErrorOr<InstituteNextSubmissionDto>> Handle(GetNextInstituteSubmissionQuery request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        scoped = InstituteSubmissionAccess.ApplyScopeFilters(scoped, request.CohortId, request.ProgrammeCourseId, request.Search)
            .Where(x => x.Status == LearnerSubmissionStatus.Submitted);

        if (request.WorkItemType.HasValue)
            scoped = scoped.Where(x => x.WorkItemType == request.WorkItemType.Value);

        if (!string.IsNullOrWhiteSpace(request.StudentSearch))
        {
            var term = request.StudentSearch.Trim().ToLowerInvariant();
            scoped = scoped.Where(x =>
                x.Learner != null && x.Learner.User != null &&
                ((x.Learner.User.UserName != null && x.Learner.User.UserName.ToLower().Contains(term)) ||
                 (x.Learner.User.Email != null && x.Learner.User.Email.ToLower().Contains(term))));
        }

        if (!string.IsNullOrWhiteSpace(request.WorkItemSearch))
        {
            var term = request.WorkItemSearch.Trim().ToLowerInvariant();
            scoped = scoped.Where(x =>
                (x.CourseLab != null && (x.CourseLab.Title.ToLower().Contains(term) || x.CourseLab.LabCode.ToLower().Contains(term))) ||
                (x.CourseAssignment != null && (x.CourseAssignment.Title.ToLower().Contains(term) || x.CourseAssignment.AssignmentCode.ToLower().Contains(term))));
        }

        if (request.SubmittedFrom.HasValue)
            scoped = scoped.Where(x => x.LastSubmittedAt.HasValue && x.LastSubmittedAt.Value >= request.SubmittedFrom.Value);
        if (request.SubmittedTo.HasValue)
            scoped = scoped.Where(x => x.LastSubmittedAt.HasValue && x.LastSubmittedAt.Value <= request.SubmittedTo.Value);

        if (request.ExcludeSubmissionId.HasValue)
            scoped = scoped.Where(x => x.Id != request.ExcludeSubmissionId.Value);

        var nextId = await InstituteSubmissionAccess.ApplySort(scoped, request.SortBy, request.SortDirection)
            .Select(x => (Guid?)x.Id)
            .FirstOrDefaultAsync(ct);

        return new InstituteNextSubmissionDto { SubmissionId = nextId };
    }
}

public sealed class GetInstituteSubmissionDetailHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    ICourseResourceRepository resources,
    ApplicationDbContext dbContext,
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

        var summary = await scoped
            .Where(x => x.Id == request.SubmissionId)
            .Select(InstituteSubmissionAccess.RowProjection)
            .FirstOrDefaultAsync(ct);

        if (summary == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        var sub = await scoped
            .AsNoTracking()
            .Include(x => x.GradedByUser)
            .Include(x => x.CourseLab!).ThenInclude(l => l.Attachments.Where(a => a.IsActive).OrderBy(a => a.OrderIndex))
            .Include(x => x.CourseAssignment!).ThenInclude(a => a.Module)
            .Include(x => x.Attempts.Where(a => a.IsActive).OrderByDescending(a => a.AttemptNumber))
            .Include(x => x.Reviews.Where(r => r.IsActive).OrderByDescending(r => r.ReviewedAt)).ThenInclude(r => r.ActorUser)
            .FirstOrDefaultAsync(x => x.Id == request.SubmissionId, ct);

        if (sub == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        var countedAttempts = sub.Attempts.Where(a => a.IsCountedForGrade).ToList();
        if (sub.Attempts.Count > 0 && countedAttempts.Count != 1)
        {
            return Error.Conflict(
                ErrorCodes.Submission.CountedAttemptInvariant,
                "Submission has an invalid counted-attempt state and requires reconciliation.");
        }

        var countedAttemptId = countedAttempts.FirstOrDefault()?.Id ?? Guid.Empty;
        var hasEditPermission = await InstituteSubmissionAccess.HasEditPermissionAsync(dbContext, user.UserId, ct);

        var sanitizer = new HtmlSanitizer();
        InstituteSubmissionBriefDto brief;
        if (sub.WorkItemType == SubmissionWorkItemType.Lab && sub.CourseLab != null)
        {
            brief = new InstituteSubmissionBriefDto
            {
                Title = sub.CourseLab.Title,
                Content = string.IsNullOrWhiteSpace(sub.CourseLab.LabContent) ? string.Empty : sanitizer.Sanitize(sub.CourseLab.LabContent),
                ContentFormat = "html",
                DueAt = sub.CourseLab.AvailableUntil,
                Files = sub.CourseLab.Attachments.Select(a => new InstituteSubmissionBriefFileDto
                {
                    Id = a.Id,
                    Name = a.Title,
                    IsExternal = a.Type == AttachmentType.ExternalUrl,
                }).ToList(),
            };
        }
        else if (sub.CourseAssignment != null)
        {
            var asg = sub.CourseAssignment;
            var courseId = asg.Module?.CourseId ?? Guid.Empty;
            var asgResources = courseId == Guid.Empty
                ? []
                : await resources.Get()
                    .AsNoTracking()
                    .Where(x => x.CourseId == courseId && x.IsActive &&
                        x.ModuleId == asg.ModuleId && (!x.LectureId.HasValue || x.LectureId == asg.LectureId))
                    .OrderBy(x => x.OrderIndex)
                    .ToListAsync(ct);

            brief = new InstituteSubmissionBriefDto
            {
                Title = asg.Title,
                Content = string.IsNullOrWhiteSpace(asg.Description) ? string.Empty : sanitizer.Sanitize(asg.Description),
                ContentFormat = "html",
                DueAt = asg.DueDate,
                Files = asgResources.Select(r => new InstituteSubmissionBriefFileDto
                {
                    Id = r.Id,
                    Name = r.Title,
                    IsExternal = r.ResourceType == AttachmentType.ExternalUrl,
                }).ToList(),
            };
        }
        else
        {
            brief = new InstituteSubmissionBriefDto();
        }

        var latestReview = sub.Reviews.FirstOrDefault();
        InstituteSubmissionReviewerDto? reviewer = null;
        if (latestReview != null)
        {
            reviewer = new InstituteSubmissionReviewerDto
            {
                UserId = latestReview.ActorUserId,
                Name = latestReview.ActorUser?.UserName ?? (latestReview.IsLegacyOrigin ? "Legacy reviewer" : "Reviewer"),
                ReviewedAt = latestReview.ReviewedAt,
            };
        }
        else if (sub.GradedAt.HasValue)
        {
            reviewer = new InstituteSubmissionReviewerDto
            {
                UserId = sub.GradedByUserId,
                Name = sub.GradedByUser?.UserName ?? "Reviewer",
                ReviewedAt = sub.GradedAt.Value,
            };
        }

        var canGrade = hasEditPermission && countedAttemptId != Guid.Empty;

        var attempts = sub.Attempts.Select(a => new InstituteSubmissionAttemptDto
        {
            AttemptId = a.Id,
            AttemptNumber = a.AttemptNumber,
            Kind = a.Kind.ToString(),
            SubmittedAt = a.SubmittedAt,
            IsLate = a.IsLate,
            FileName = a.FileName,
            FileSizeBytes = a.FileSizeBytes,
            ContentType = a.ContentType,
            DownloadUrl = !string.IsNullOrWhiteSpace(a.FileBlobKey) && storage.IsConfigured
                ? storage.GenerateReadSasUrl(config.Storage.PrivateContainer, a.FileBlobKey, a.FileName).Url.ToString()
                : null,
            ExternalUrl = a.ExternalUrl,
            Language = a.Language,
            SourceCode = a.SourceCode,
            TestsPassed = a.TestsPassed,
            TestsTotal = a.TestsTotal,
            AutoScore = a.AutoScore,
            ExecutionTimeMs = a.ExecutionTimeMs,
            TestResults = ParseTestResults(a.TestResultsJson),
            IsCountedForGrade = a.IsCountedForGrade,
        }).ToList();

        var history = sub.Reviews.Select(r => new InstituteSubmissionReviewHistoryDto
        {
            Id = r.Id,
            AttemptId = r.AttemptId,
            Action = r.Action.ToString(),
            Score = r.Score,
            MaxPoints = r.MaxPoints,
            FeedbackText = r.FeedbackText,
            ReviewerName = r.ActorUser?.UserName ?? (r.IsLegacyOrigin ? "Legacy reviewer" : "Reviewer"),
            ReviewedAt = r.ReviewedAt,
            IsLegacyOrigin = r.IsLegacyOrigin,
        }).ToList();

        return new InstituteSubmissionDetailDto
        {
            Summary = summary,
            Version = sub.ReviewVersion.ToString(),
            CountedAttemptId = countedAttemptId,
            ReviewedAttemptId = sub.ReviewedAttemptId,
            FeedbackText = sub.FeedbackText,
            Brief = brief,
            Reviewer = reviewer,
            Capabilities = new InstituteSubmissionCapabilitiesDto
            {
                CanGrade = canGrade,
            },
            ReviewHistory = history,
            Attempts = attempts,
        };
    }

    private static List<InstituteSubmissionTestResultDto>? ParseTestResults(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        var rows = SubmissionMapper.DeserializeTestResults(json);
        return rows.Select(r => new InstituteSubmissionTestResultDto
        {
            Name = r.Name,
            Passed = r.Passed,
            Verdict = r.ResultLabel,
            RuntimeMs = TryParseRuntimeMs(r.Time),
            IsHidden = false,
            Details = r.Details,
        }).ToList();
    }

    private static int? TryParseRuntimeMs(string? time)
    {
        if (string.IsNullOrWhiteSpace(time)) return null;
        var digits = new string(time.TakeWhile(char.IsDigit).ToArray());
        return int.TryParse(digits, out var ms) ? ms : null;
    }
}

public sealed class DownloadInstituteSubmissionAttemptHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    UserContext user,
    IBlobStorageService storage,
    AppConfiguration config)
    : IRequestHandler<DownloadInstituteSubmissionAttemptQuery, ErrorOr<InstituteSubmissionDownloadDto>>
{
    public async Task<ErrorOr<InstituteSubmissionDownloadDto>> Handle(DownloadInstituteSubmissionAttemptQuery request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        var attempt = await scoped
            .Where(x => x.Id == request.SubmissionId)
            .SelectMany(x => x.Attempts.Where(a => a.IsActive && a.Id == request.AttemptId))
            .Select(a => new { a.FileBlobKey, a.FileName, a.ExternalUrl })
            .FirstOrDefaultAsync(ct);

        if (attempt == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission attempt not found.");

        if (!string.IsNullOrWhiteSpace(attempt.FileBlobKey))
        {
            if (!storage.IsConfigured)
                return Error.Failure(ErrorCodes.Submission.StorageUnavailable, "Submission file storage is currently unavailable.");

            var sas = storage.GenerateReadSasUrl(config.Storage.PrivateContainer, attempt.FileBlobKey, attempt.FileName);
            return new InstituteSubmissionDownloadDto
            {
                Url = sas.Url.ToString(),
                ExpiresAtUtc = sas.ExpiresAt.UtcDateTime,
            };
        }

        if (InstituteSubmissionAccess.TryNormalizeHttpUrl(attempt.ExternalUrl, out var normalizedUrl))
        {
            return new InstituteSubmissionDownloadDto
            {
                Url = normalizedUrl!,
                ExpiresAtUtc = null,
            };
        }

        return Error.NotFound(ErrorCodes.Submission.BlobNotFound, "No file or link is attached to this attempt.");
    }
}

public sealed class DownloadInstituteSubmissionBriefFileHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    ICourseResourceRepository resources,
    UserContext user,
    IBlobStorageService storage,
    AppConfiguration config)
    : IRequestHandler<DownloadInstituteSubmissionBriefFileQuery, ErrorOr<InstituteSubmissionDownloadDto>>
{
    public async Task<ErrorOr<InstituteSubmissionDownloadDto>> Handle(DownloadInstituteSubmissionBriefFileQuery request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        var sub = await scoped
            .AsNoTracking()
            .Include(x => x.CourseLab!).ThenInclude(l => l.Attachments.Where(a => a.IsActive))
            .Include(x => x.CourseAssignment!).ThenInclude(a => a.Module)
            .FirstOrDefaultAsync(x => x.Id == request.SubmissionId, ct);

        if (sub == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        string? rawUrl = null;
        AttachmentType type = default;
        string? title = null;

        if (sub.WorkItemType == SubmissionWorkItemType.Lab && sub.CourseLab != null)
        {
            var attachment = sub.CourseLab.Attachments.FirstOrDefault(a => a.Id == request.FileId);
            if (attachment == null)
                return Error.NotFound(ErrorCodes.Submission.NotFound, "Attachment not found.");

            rawUrl = attachment.Url;
            type = attachment.Type;
            title = attachment.Title;
        }
        else if (sub.CourseAssignment != null)
        {
            var asg = sub.CourseAssignment;
            var courseId = asg.Module?.CourseId ?? Guid.Empty;
            var resource = await resources.Get()
                .AsNoTracking()
                .FirstOrDefaultAsync(x =>
                    x.Id == request.FileId &&
                    x.IsActive &&
                    x.CourseId == courseId &&
                    x.ModuleId == asg.ModuleId &&
                    (!x.LectureId.HasValue || x.LectureId == asg.LectureId), ct);

            if (resource == null)
                return Error.NotFound(ErrorCodes.Submission.NotFound, "Attachment not found.");

            rawUrl = resource.ResourceUrl;
            type = resource.ResourceType;
            title = resource.Title;
        }
        else
        {
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Attachment not found.");
        }

        if (string.IsNullOrWhiteSpace(rawUrl))
            return Error.NotFound(ErrorCodes.Submission.BlobNotFound, "Attachment file is missing.");

        if (type == AttachmentType.ExternalUrl)
        {
            return InstituteSubmissionAccess.TryNormalizeHttpUrl(rawUrl, out var normalizedUrl)
                ? new InstituteSubmissionDownloadDto { Url = normalizedUrl!, ExpiresAtUtc = null }
                : Error.Validation(ErrorCodes.Submission.PayloadRequired, "Invalid attachment URL.");
        }

        if (!storage.IsConfigured)
            return Error.Failure(ErrorCodes.Submission.StorageUnavailable, "File storage is currently unavailable.");

        var downloadUrl = CourseBlobUrlHelper.ResolveDownloadUrl(
            storage,
            config.Storage.PublicContainer,
            config.Storage.PrivateContainer,
            rawUrl,
            type,
            title);

        if (string.IsNullOrWhiteSpace(downloadUrl))
            return Error.NotFound(ErrorCodes.Submission.BlobNotFound, "Attachment file is missing.");

        return new InstituteSubmissionDownloadDto
        {
            Url = downloadUrl,
            ExpiresAtUtc = null,
        };
    }
}
