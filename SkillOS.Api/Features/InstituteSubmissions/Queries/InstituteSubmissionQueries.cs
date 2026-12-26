using System.Linq.Expressions;
using ErrorOr;
using Ganss.Xss;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Api.Features.LearnerSubmissions;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.InstituteContests;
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

        var roles = account.UserRoles.Where(x => x.IsActive && !x.IsDeleted).Select(x => x.RoleId).ToList();
        var baseQuery = submissions.Get()
            .Where(x => x.IsActive);

        if (roles.Contains(SystemRoles.Administrator))
            return baseQuery;

        var hasInstituteAdmin = roles.Contains(SystemRoles.InstituteAdmin) && account.UniversityId.HasValue;
        var hasInstructor = roles.Contains(SystemRoles.Instructor) && account.UniversityId.HasValue;
        var hasSkillOsMentor = roles.Contains(SystemRoles.SkillOSMentor);

        if (!hasInstituteAdmin && !hasInstructor && !hasSkillOsMentor)
            return null;

        var universityId = account.UniversityId ?? Guid.Empty;
        var mentorCohorts = cohortMentors.Get()
            .Where(cm => !cm.IsDeleted &&
                         cm.IsActive &&
                         cm.Instructor != null &&
                         !cm.Instructor.IsDeleted &&
                         cm.Instructor.IsActive &&
                         cm.Instructor.UserId == userId &&
                         cm.Cohort != null &&
                         !cm.Cohort.IsDeleted &&
                         cm.Cohort.UniversityId == universityId)
            .Select(cm => new { cm.CohortId, cm.Semester });

        return baseQuery.Where(x =>
            (hasInstituteAdmin &&
             x.ProgrammeCourse != null &&
             x.ProgrammeCourse.IsActive &&
             x.ProgrammeCourse.Programme != null &&
             x.ProgrammeCourse.Programme.UniversityId == universityId) ||
            (hasInstructor &&
             x.ProgrammeCourse != null &&
             x.ProgrammeCourse.IsActive &&
             x.ProgrammeCourse.Programme != null &&
             x.ProgrammeCourse.Programme.UniversityId == universityId &&
             x.Learner != null &&
             !x.Learner.IsDeleted &&
             x.Learner.CohortId.HasValue &&
             (mentorCohorts.Any(mc =>
                  mc.CohortId == x.Learner.CohortId.Value &&
                  (!mc.Semester.HasValue || mc.Semester == x.ProgrammeCourse.Semester)) ||
              (x.Learner.Cohort != null &&
               !x.Learner.Cohort.IsDeleted &&
               x.Learner.Cohort.LeadInstructor != null &&
               !x.Learner.Cohort.LeadInstructor.IsDeleted &&
               x.Learner.Cohort.LeadInstructor.IsActive &&
               x.Learner.Cohort.LeadInstructor.UserId == userId))) ||
            (hasSkillOsMentor &&
             ((x.ProgrammeCourse != null &&
               x.ProgrammeCourse.IsActive &&
               x.ProgrammeCourse.Course != null &&
               x.ProgrammeCourse.Course.Instructor != null &&
               x.ProgrammeCourse.Course.Instructor.IsActive &&
               x.ProgrammeCourse.Course.Instructor.UserId == userId) ||
              (x.CourseLab != null &&
               x.CourseLab.Module != null &&
               x.CourseLab.Module.Course != null &&
               x.CourseLab.Module.Course.Instructor != null &&
               x.CourseLab.Module.Course.Instructor.IsActive &&
               x.CourseLab.Module.Course.Instructor.UserId == userId) ||
              (x.CourseAssignment != null &&
               x.CourseAssignment.Module != null &&
               x.CourseAssignment.Module.Course != null &&
               x.CourseAssignment.Module.Course.Instructor != null &&
               x.CourseAssignment.Module.Course.Instructor.IsActive &&
               x.CourseAssignment.Module.Course.Instructor.UserId == userId))));
    }

    public static IQueryable<LearnerSubmission> ApplyScopeFilters(
        IQueryable<LearnerSubmission> query,
        Guid? cohortId,
        Guid? programmeCourseId,
        string? search,
        Guid? workItemId = null)
    {
        if (cohortId.HasValue)
            query = query.Where(x => x.ProgrammeCourse!.CohortId == cohortId.Value);
        if (programmeCourseId.HasValue)
            query = query.Where(x => x.ProgrammeCourseId == programmeCourseId.Value);
        if (workItemId.HasValue)
            query = query.Where(x => x.CourseLabId == workItemId.Value || x.CourseAssignmentId == workItemId.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var trimmed = search.Trim();
            var term = trimmed.ToLowerInvariant();
            var isGuid = Guid.TryParse(trimmed, out var submissionGuid);

            query = query.Where(x =>
                (isGuid && x.Id == submissionGuid) ||
                (x.Learner != null &&
                    ((x.Learner.FullName != null && x.Learner.FullName.ToLower().Contains(term)) ||
                     (x.Learner.User != null &&
                        ((x.Learner.User.UserName != null && x.Learner.User.UserName.ToLower().Contains(term)) ||
                         (x.Learner.User.Email != null && x.Learner.User.Email.ToLower().Contains(term)))))) ||
                (x.CourseLab != null && (x.CourseLab.Title.ToLower().Contains(term) || x.CourseLab.LabCode.ToLower().Contains(term))) ||
                (x.CourseAssignment != null && (x.CourseAssignment.Title.ToLower().Contains(term) || x.CourseAssignment.AssignmentCode.ToLower().Contains(term))) ||
                (x.ProgrammeCourse != null &&
                    (x.ProgrammeCourse.CourseCode.ToLower().Contains(term) ||
                     (x.ProgrammeCourse.Course != null && x.ProgrammeCourse.Course.Title.ToLower().Contains(term)))));
        }

        return query;
    }

    public static IQueryable<LearnerSubmission> ApplyQueueFilters(
        IQueryable<LearnerSubmission> query,
        SubmissionWorkItemType? workItemType,
        string? studentSearch,
        string? workItemSearch,
        DateTime? submittedFrom,
        DateTime? submittedTo)
    {
        if (workItemType.HasValue)
            query = query.Where(x => x.WorkItemType == workItemType.Value);

        if (!string.IsNullOrWhiteSpace(studentSearch))
        {
            var term = studentSearch.Trim().ToLowerInvariant();
            query = query.Where(x =>
                x.Learner != null &&
                ((x.Learner.FullName != null && x.Learner.FullName.ToLower().Contains(term)) ||
                 (x.Learner.User != null &&
                    ((x.Learner.User.UserName != null && x.Learner.User.UserName.ToLower().Contains(term)) ||
                     (x.Learner.User.Email != null && x.Learner.User.Email.ToLower().Contains(term))))));
        }

        if (!string.IsNullOrWhiteSpace(workItemSearch))
        {
            var term = workItemSearch.Trim().ToLowerInvariant();
            query = query.Where(x =>
                (x.CourseLab != null && (x.CourseLab.Title.ToLower().Contains(term) || x.CourseLab.LabCode.ToLower().Contains(term))) ||
                (x.CourseAssignment != null && (x.CourseAssignment.Title.ToLower().Contains(term) || x.CourseAssignment.AssignmentCode.ToLower().Contains(term))));
        }

        if (submittedFrom.HasValue)
            query = query.Where(x => x.LastSubmittedAt.HasValue && x.LastSubmittedAt.Value >= submittedFrom.Value);
        if (submittedTo.HasValue)
            query = query.Where(x => x.LastSubmittedAt.HasValue && x.LastSubmittedAt.Value <= submittedTo.Value);

        return query;
    }

    public static IOrderedQueryable<LearnerSubmission> ApplySort(
        IQueryable<LearnerSubmission> query,
        string? sortBy,
        string? sortDirection)
    {
        var asc = string.Equals(sortDirection, "asc", StringComparison.OrdinalIgnoreCase);
        return (sortBy ?? "lastSubmittedAt").ToLowerInvariant() switch
        {
            "learnername" => asc
                ? query.OrderBy(x => EF.Functions.Collate(x.Learner!.FullName != "" ? x.Learner!.FullName : (x.Learner!.User!.UserName ?? "Learner"), "C")).ThenBy(x => x.Id)
                : query.OrderByDescending(x => EF.Functions.Collate(x.Learner!.FullName != "" ? x.Learner!.FullName : (x.Learner!.User!.UserName ?? "Learner"), "C")).ThenByDescending(x => x.Id),
            "score" => asc
                ? query.OrderBy(x => x.Score == null ? 1 : 0).ThenBy(x => x.Score).ThenBy(x => x.Id)
                : query.OrderBy(x => x.Score == null ? 1 : 0).ThenByDescending(x => x.Score).ThenByDescending(x => x.Id),
            _ => asc
                ? query.OrderBy(x => x.LastSubmittedAt).ThenBy(x => x.Id)
                : query.OrderByDescending(x => x.LastSubmittedAt).ThenByDescending(x => x.Id),
        };
    }

    public static readonly Expression<Func<LearnerSubmission, InstituteSubmissionRowDto>> RowProjection = x => new InstituteSubmissionRowDto
    {
        SubmissionId = x.Id,
        Source = InstituteSubmissionSources.LearnerWork,
        LearnerId = x.LearnerId,
        LearnerName = x.Learner != null
            ? (!string.IsNullOrWhiteSpace(x.Learner.FullName)
                ? x.Learner.FullName
                : (x.Learner.User != null ? x.Learner.User.UserName ?? "Learner" : "Learner"))
            : "Learner",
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

    public static async Task<IQueryable<InstituteContestSubmission>?> ScopeContestSubmissionsAsync(
        IUserRepository users,
        IInstituteContestSubmissionRepository contestSubmissions,
        Guid userId,
        CancellationToken ct)
    {
        var account = await users.Get()
            .Include(x => x.UserRoles)
            .FirstOrDefaultAsync(x => x.Id == userId && x.IsActive, ct);
        if (account == null) return null;

        var roles = account.UserRoles.Where(x => x.IsActive).Select(x => x.RoleId).ToList();
        var baseQuery = contestSubmissions.Get()
            .Where(x => !x.IsDeleted && x.Contest != null && !x.Contest.IsDeleted);

        if (roles.Contains(SystemRoles.Administrator))
            return baseQuery;

        if (roles.Contains(SystemRoles.InstituteAdmin) && account.UniversityId.HasValue)
        {
            return baseQuery.Where(x => x.Contest!.UniversityId == account.UniversityId.Value);
        }

        return null;
    }

    public static IQueryable<InstituteContestSubmission> ApplyContestFilters(
        IQueryable<InstituteContestSubmission> query,
        Guid? contestId,
        string? search,
        LearnerSubmissionStatus? status = null,
        string? studentSearch = null,
        string? workItemSearch = null,
        DateTime? submittedFrom = null,
        DateTime? submittedTo = null,
        IQueryable<SkillOS.Domain.User.User>? usersQuery = null)
    {
        if (contestId.HasValue)
            query = query.Where(x => x.ContestId == contestId.Value);

        if (status.HasValue)
        {
            if (status.Value == LearnerSubmissionStatus.Submitted)
                query = query.Where(x => x.Verdict == "Pending");
            else
                query = query.Where(x => x.Verdict != "Pending");
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            var matchingUserIds = usersQuery?
                .Where(u => u.Email != null && u.Email.ToLower().Contains(term))
                .Select(u => u.Id);

            query = query.Where(x =>
                (matchingUserIds != null && matchingUserIds.Contains(x.UserId)) ||
                (x.Participant != null &&
                    (x.Participant.StudentNameSnapshot.ToLower().Contains(term) ||
                     x.Participant.RollNumberSnapshot.ToLower().Contains(term))) ||
                x.ProblemCodeSnapshot.ToLower().Contains(term) ||
                x.ProblemTitleSnapshot.ToLower().Contains(term) ||
                (x.Contest != null &&
                    (x.Contest.Title.ToLower().Contains(term) ||
                     x.Contest.Code.ToLower().Contains(term))));
        }

        if (!string.IsNullOrWhiteSpace(studentSearch))
        {
            var term = studentSearch.Trim().ToLowerInvariant();
            var matchingUserIds = usersQuery?
                .Where(u => u.Email != null && u.Email.ToLower().Contains(term))
                .Select(u => u.Id);

            query = query.Where(x =>
                (matchingUserIds != null && matchingUserIds.Contains(x.UserId)) ||
                (x.Participant != null &&
                (x.Participant.StudentNameSnapshot.ToLower().Contains(term) ||
                 x.Participant.RollNumberSnapshot.ToLower().Contains(term))));
        }

        if (!string.IsNullOrWhiteSpace(workItemSearch))
        {
            var term = workItemSearch.Trim().ToLowerInvariant();
            query = query.Where(x =>
                x.ProblemCodeSnapshot.ToLower().Contains(term) ||
                x.ProblemTitleSnapshot.ToLower().Contains(term));
        }

        if (submittedFrom.HasValue)
            query = query.Where(x => x.SubmittedAtUtc >= submittedFrom.Value);
        if (submittedTo.HasValue)
            query = query.Where(x => x.SubmittedAtUtc <= submittedTo.Value);

        return query;
    }

    public static readonly Expression<Func<InstituteContestSubmission, InstituteSubmissionRowDto>> ContestRowProjection = x => new InstituteSubmissionRowDto
    {
        SubmissionId = x.Id,
        Source = InstituteSubmissionSources.Contest,
        LearnerId = x.UserId,
        LearnerName = x.Participant != null && !string.IsNullOrEmpty(x.Participant.StudentNameSnapshot)
            ? x.Participant.StudentNameSnapshot
            : "Participant",
        LearnerEmail = string.Empty,
        RollNumber = x.Participant != null ? x.Participant.RollNumberSnapshot : null,
        CohortId = null,
        ProgrammeCourseId = x.ContestId,
        CourseCode = x.Contest != null ? x.Contest.Code : string.Empty,
        CourseTitle = x.Contest != null ? x.Contest.Title : string.Empty,
        BatchName = x.Participant != null ? x.Participant.SectionSnapshot : string.Empty,
        Semester = 0,
        WorkItemId = x.ProblemId,
        WorkItemCode = x.ProblemCodeSnapshot,
        WorkItemTitle = x.ProblemTitleSnapshot,
        WorkItemType = "Contest",
        Status = x.Verdict == "Pending" ? "Submitted" : "Graded",
        AttemptCount = 1,
        CountedAttemptId = x.Id,
        IsLate = false,
        LastSubmittedAt = x.SubmittedAtUtc,
        Score = x.Verdict == "Pending" ? null : (decimal?)x.Score,
        MaxPoints = x.Problem != null ? x.Problem.Points : 100,
        GradedAt = x.Verdict == "Pending" ? null : (x.UpdatedAt ?? x.SubmittedAtUtc),
        GradedByName = null,
        IsEdited = x.UpdatedBy != null,
        RuntimeMs = x.RuntimeMs,
    };
}

public sealed class GetInstituteSubmissionsHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    IInstituteContestSubmissionRepository contestSubmissions,
    ICohortMentorRepository cohortMentors,
    UserContext user)
    : IRequestHandler<GetInstituteSubmissionsQuery, ErrorOr<PagedResult<InstituteSubmissionRowDto>>>
{
    public async Task<ErrorOr<PagedResult<InstituteSubmissionRowDto>>> Handle(GetInstituteSubmissionsQuery request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var asc = string.Equals(request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase);

        var includeLearnerSubmissions = !request.ContestId.HasValue;
        var includeContestSubmissions = !request.CohortId.HasValue &&
            !request.ProgrammeCourseId.HasValue &&
            !request.WorkItemId.HasValue &&
            !request.WorkItemType.HasValue;

        var learnerQuery = scoped.Where(_ => false);
        var contestQuery = contestSubmissions.Get().Where(_ => false);
        var learnerTotal = 0;
        var contestTotal = 0;

        if (includeLearnerSubmissions)
        {
            learnerQuery = InstituteSubmissionAccess.ApplyScopeFilters(scoped, request.CohortId, request.ProgrammeCourseId, request.Search, request.WorkItemId);
            if (request.Status.HasValue)
                learnerQuery = learnerQuery.Where(x => x.Status == request.Status.Value);

            learnerQuery = InstituteSubmissionAccess.ApplyQueueFilters(
                learnerQuery,
                request.WorkItemType,
                request.StudentSearch,
                request.WorkItemSearch,
                request.SubmittedFrom,
                request.SubmittedTo);

            learnerTotal = await learnerQuery.CountAsync(ct);
        }

        if (includeContestSubmissions)
        {
            var scopedContests = await InstituteSubmissionAccess.ScopeContestSubmissionsAsync(users, contestSubmissions, user.UserId, ct);
            if (scopedContests != null)
            {
                contestQuery = InstituteSubmissionAccess.ApplyContestFilters(
                    scopedContests,
                    request.ContestId,
                    request.Search,
                    request.Status,
                    request.StudentSearch,
                    request.WorkItemSearch,
                    request.SubmittedFrom,
                    request.SubmittedTo,
                    users.Get());

                contestTotal = await contestQuery.CountAsync(ct);
            }
        }

        var total = learnerTotal + contestTotal;
        var offset = (long)(page - 1) * pageSize;
        if (offset >= total)
        {
            return new PagedResult<InstituteSubmissionRowDto>
            {
                Items = [], TotalCount = total, Page = page, PageSize = pageSize,
            };
        }

        // Taking the first offset+pageSize rows from each source is sufficient to produce
        // the globally sorted page, while keeping materialization bounded.
        var candidates = new List<InstituteSubmissionRowDto>();
        var candidateCount = (int)Math.Min(total, offset + pageSize);
        candidates.AddRange(await InstituteSubmissionAccess.ApplySort(learnerQuery, request.SortBy, request.SortDirection)
            .Take(candidateCount).Select(InstituteSubmissionAccess.RowProjection).ToListAsync(ct));
        var sortBy = string.IsNullOrWhiteSpace(request.SortBy) ? "lastSubmittedAt" : request.SortBy;
        var orderedContestQuery = sortBy.Equals("learnerName", StringComparison.OrdinalIgnoreCase)
            ? (asc
                ? contestQuery.OrderBy(x => EF.Functions.Collate(x.Participant != null && x.Participant.StudentNameSnapshot != "" ? x.Participant.StudentNameSnapshot : "Participant", "C")).ThenBy(x => x.Id)
                : contestQuery.OrderByDescending(x => EF.Functions.Collate(x.Participant != null && x.Participant.StudentNameSnapshot != "" ? x.Participant.StudentNameSnapshot : "Participant", "C")).ThenByDescending(x => x.Id))
            : sortBy.Equals("score", StringComparison.OrdinalIgnoreCase)
                ? (asc
                    ? contestQuery.OrderBy(x => x.Verdict == "Pending" ? 1 : 0).ThenBy(x => x.Verdict == "Pending" ? null : (int?)x.Score).ThenBy(x => x.Id)
                    : contestQuery.OrderBy(x => x.Verdict == "Pending" ? 1 : 0).ThenByDescending(x => x.Verdict == "Pending" ? null : (int?)x.Score).ThenByDescending(x => x.Id))
                : (asc ? contestQuery.OrderBy(x => x.SubmittedAtUtc).ThenBy(x => x.Id) : contestQuery.OrderByDescending(x => x.SubmittedAtUtc).ThenByDescending(x => x.Id));
        candidates.AddRange(await orderedContestQuery
            .Take(candidateCount).Select(InstituteSubmissionAccess.ContestRowProjection).ToListAsync(ct));

        if (candidates.Count > 0)
        {
            var userIds = candidates.Select(r => r.LearnerId).Distinct().ToList();
            var userEmails = await users.Get().AsNoTracking().Where(u => userIds.Contains(u.Id))
                .ToDictionaryAsync(u => u.Id, u => u.Email ?? string.Empty, ct);
            foreach (var row in candidates)
                if (userEmails.TryGetValue(row.LearnerId, out var email)) row.LearnerEmail = email;
        }

        var ordered = sortBy.ToLowerInvariant() switch
        {
            "learnername" => asc
                ? candidates.OrderBy(x => x.LearnerName ?? string.Empty, StringComparer.Ordinal).ThenBy(x => x.SubmissionId).ToList()
                : candidates.OrderByDescending(x => x.LearnerName ?? string.Empty, StringComparer.Ordinal).ThenByDescending(x => x.SubmissionId).ToList(),
            "score" => asc
                ? candidates.OrderBy(x => x.Score == null ? 1 : 0).ThenBy(x => x.Score).ThenBy(x => x.SubmissionId).ToList()
                : candidates.OrderBy(x => x.Score == null ? 1 : 0).ThenByDescending(x => x.Score).ThenByDescending(x => x.SubmissionId).ToList(),
            _ => asc ? candidates.OrderBy(x => x.LastSubmittedAt).ThenBy(x => x.SubmissionId).ToList() : candidates.OrderByDescending(x => x.LastSubmittedAt).ThenByDescending(x => x.SubmissionId).ToList(),
        };
        var items = ordered
            .Skip((int)offset)
            .Take(pageSize)
            .ToList();

        return new PagedResult<InstituteSubmissionRowDto>
        {
            Items = items,
            TotalCount = total,
            Page = page,
            PageSize = pageSize,
        };
    }
}

public sealed class GetInstituteSubmissionsSummaryHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    IInstituteContestSubmissionRepository contestSubmissions,
    ICohortMentorRepository cohortMentors,
    UserContext user)
    : IRequestHandler<GetInstituteSubmissionsSummaryQuery, ErrorOr<InstituteSubmissionSummaryDto>>
{
    public async Task<ErrorOr<InstituteSubmissionSummaryDto>> Handle(GetInstituteSubmissionsSummaryQuery request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        var summary = new InstituteSubmissionSummaryDto();
        IQueryable<Guid>? learnerUserIdsQuery = null;
        IQueryable<Guid>? contestUserIdsQuery = null;

        if (!request.ContestId.HasValue)
        {
            var learnerQuery = InstituteSubmissionAccess.ApplyScopeFilters(scoped, request.CohortId, request.ProgrammeCourseId, request.Search, request.WorkItemId);
            if (request.WorkItemType.HasValue)
                learnerQuery = learnerQuery.Where(x => x.WorkItemType == request.WorkItemType.Value);
            learnerUserIdsQuery = learnerQuery.Select(x => x.Learner!.UserId);
            var learnerSummary = await learnerQuery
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

            if (learnerSummary != null)
            {
                summary.Total += learnerSummary.Total;
                summary.NeedsGrading += learnerSummary.NeedsGrading;
                summary.Graded += learnerSummary.Graded;
                summary.Labs += learnerSummary.Labs;
                summary.Assignments += learnerSummary.Assignments;
            }
        }

        if (!request.CohortId.HasValue && !request.ProgrammeCourseId.HasValue && !request.WorkItemId.HasValue && !request.WorkItemType.HasValue)
        {
            var scopedContests = await InstituteSubmissionAccess.ScopeContestSubmissionsAsync(users, contestSubmissions, user.UserId, ct);
            if (scopedContests != null)
            {
                var contestQuery = InstituteSubmissionAccess.ApplyContestFilters(scopedContests, request.ContestId, request.Search, usersQuery: users.Get());
                contestUserIdsQuery = contestQuery.Where(x => x.Participant != null).Select(x => x.Participant!.UserId);
                var contestSummary = await contestQuery
                    .GroupBy(_ => 1)
                    .Select(g => new
                    {
                        Total = g.Count(),
                        NeedsGrading = g.Count(x => x.Verdict == "Pending"),
                        Graded = g.Count(x => x.Verdict != "Pending"),
                        AutoGraded = g.Count(x => x.Verdict != "Pending" && x.UpdatedBy == null),
                    })
                    .FirstOrDefaultAsync(ct);

                if (contestSummary != null)
                {
                    summary.Total += contestSummary.Total;
                    summary.NeedsGrading += contestSummary.NeedsGrading;
                    summary.Graded += contestSummary.Graded;
                    summary.AutoGraded += contestSummary.AutoGraded;
                    summary.Contests = contestSummary.Total;
                }
            }
        }

        if (learnerUserIdsQuery != null && contestUserIdsQuery != null)
        {
            summary.DistinctLearners = await learnerUserIdsQuery.Union(contestUserIdsQuery).Distinct().CountAsync(ct);
        }
        else if (learnerUserIdsQuery != null)
        {
            summary.DistinctLearners = await learnerUserIdsQuery.Distinct().CountAsync(ct);
        }
        else if (contestUserIdsQuery != null)
        {
            summary.DistinctLearners = await contestUserIdsQuery.Distinct().CountAsync(ct);
        }

        return summary;
    }
}

public sealed class GetInstituteSubmissionFiltersHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    IInstituteContestRepository contests,
    ICohortMentorRepository cohortMentors,
    SkillOS.Api.Shared.IInstructorBatchScope instructorBatchScope,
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
        else if (string.Equals(request.Kind, "contest", StringComparison.OrdinalIgnoreCase))
        {
            var account = await users.Get()
                .Include(x => x.UserRoles)
                .FirstOrDefaultAsync(x => x.Id == user.UserId && x.IsActive, ct);

            var activeRoles = account?.UserRoles.Where(r => r.IsActive).Select(r => r.RoleId).ToList() ?? [];
            var isAdmin = activeRoles.Contains(SystemRoles.Administrator);
            var isInstituteAdmin = activeRoles.Contains(SystemRoles.InstituteAdmin);
            var isInstructor = activeRoles.Contains(SystemRoles.Instructor);
            var contestQuery = contests.Get().Where(c => !c.IsDeleted);
            if (!isAdmin)
            {
                if (isInstituteAdmin && account?.UniversityId is Guid adminUniversityId)
                {
                    contestQuery = contestQuery.Where(c => c.UniversityId == adminUniversityId);
                }
                else if (isInstructor && account?.UniversityId is Guid instructorUniversityId)
                {
                    var batchScope = await instructorBatchScope.ResolveAsync(instructorUniversityId, ct);
                    contestQuery = contestQuery.Where(c =>
                        c.UniversityId == instructorUniversityId &&
                        (!c.Cohorts.Any(cc => !cc.IsDeleted) ||
                         c.Cohorts.Any(cc => !cc.IsDeleted && batchScope.AssignedCohortIds.Contains(cc.CohortId))));
                }
                else
                {
                    contestQuery = contestQuery.Where(_ => false);
                }
            }

            optionsQuery = contestQuery.Select(c => new InstituteSubmissionFilterOptionDto
            {
                Id = c.Id,
                Label = c.Title,
            });
        }
        else
        {
            return Error.Validation(ErrorCodes.Validation.InvalidFormat, "Unsupported filter kind. Use 'cohort', 'programmeCourse', or 'contest'.");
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
    IInstituteContestSubmissionRepository contestSubmissions,
    ICohortMentorRepository cohortMentors,
    UserContext user)
    : IRequestHandler<GetNextInstituteSubmissionQuery, ErrorOr<InstituteNextSubmissionDto>>
{
    public async Task<ErrorOr<InstituteNextSubmissionDto>> Handle(GetNextInstituteSubmissionQuery request, CancellationToken ct)
    {
        if (request.ContestId.HasValue)
        {
            var scopedContests = await InstituteSubmissionAccess.ScopeContestSubmissionsAsync(users, contestSubmissions, user.UserId, ct);
            if (scopedContests == null)
                return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

            var contestQuery = InstituteSubmissionAccess.ApplyContestFilters(
                scopedContests, request.ContestId, request.Search, LearnerSubmissionStatus.Submitted,
                request.StudentSearch, request.WorkItemSearch, request.SubmittedFrom, request.SubmittedTo, users.Get());
            if (request.ExcludeSubmissionId.HasValue)
                contestQuery = contestQuery.Where(x => x.Id != request.ExcludeSubmissionId.Value);
            var contestNextId = await (string.Equals(request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase)
                    ? contestQuery.OrderBy(x => x.SubmittedAtUtc).ThenBy(x => x.Id)
                    : contestQuery.OrderByDescending(x => x.SubmittedAtUtc).ThenByDescending(x => x.Id))
                .Select(x => (Guid?)x.Id).FirstOrDefaultAsync(ct);
            return new InstituteNextSubmissionDto
            {
                SubmissionId = contestNextId,
                Source = contestNextId.HasValue ? InstituteSubmissionSources.Contest : null,
            };
        }

        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");

        scoped = InstituteSubmissionAccess.ApplyScopeFilters(scoped, request.CohortId, request.ProgrammeCourseId, request.Search, request.WorkItemId)
            .Where(x => x.Status == LearnerSubmissionStatus.Submitted);

        scoped = InstituteSubmissionAccess.ApplyQueueFilters(
            scoped,
            request.WorkItemType,
            request.StudentSearch,
            request.WorkItemSearch,
            request.SubmittedFrom,
            request.SubmittedTo);

        if (request.ExcludeSubmissionId.HasValue)
            scoped = scoped.Where(x => x.Id != request.ExcludeSubmissionId.Value);

        // The unfiltered queue includes both learner work and contest submissions.
        if (!request.CohortId.HasValue && !request.ProgrammeCourseId.HasValue && !request.WorkItemType.HasValue)
        {
            var contestScope = await InstituteSubmissionAccess.ScopeContestSubmissionsAsync(users, contestSubmissions, user.UserId, ct);
            if (contestScope != null)
            {
                var contestQueue = InstituteSubmissionAccess.ApplyContestFilters(contestScope, null, request.Search, LearnerSubmissionStatus.Submitted,
                    request.StudentSearch, request.WorkItemSearch, request.SubmittedFrom, request.SubmittedTo, users.Get());
                if (request.ExcludeSubmissionId.HasValue) contestQueue = contestQueue.Where(x => x.Id != request.ExcludeSubmissionId.Value);
                var sortBy = string.IsNullOrWhiteSpace(request.SortBy) ? "lastSubmittedAt" : request.SortBy;
                var contestOrder = sortBy.Equals("learnerName", StringComparison.OrdinalIgnoreCase)
                    ? (string.Equals(request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase) ? contestQueue.OrderBy(x => x.Participant!.StudentNameSnapshot).ThenBy(x => x.Id) : contestQueue.OrderByDescending(x => x.Participant!.StudentNameSnapshot).ThenByDescending(x => x.Id))
                    : sortBy.Equals("score", StringComparison.OrdinalIgnoreCase)
                        ? (string.Equals(request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase) ? contestQueue.OrderBy(x => x.Id) : contestQueue.OrderByDescending(x => x.Id))
                        : (string.Equals(request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase) ? contestQueue.OrderBy(x => x.SubmittedAtUtc).ThenBy(x => x.Id) : contestQueue.OrderByDescending(x => x.SubmittedAtUtc).ThenByDescending(x => x.Id));
                var contestRow = await contestOrder.Select(InstituteSubmissionAccess.ContestRowProjection).FirstOrDefaultAsync(ct);
                var learnerRow = await InstituteSubmissionAccess.ApplySort(scoped, request.SortBy, request.SortDirection)
                    .Select(InstituteSubmissionAccess.RowProjection).FirstOrDefaultAsync(ct);
                var asc = string.Equals(request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase);
                if (contestRow != null && (learnerRow == null || (sortBy.ToLowerInvariant() switch
                    {
                        "learnername" => (asc ? StringComparer.OrdinalIgnoreCase.Compare(contestRow.LearnerName, learnerRow.LearnerName) : StringComparer.OrdinalIgnoreCase.Compare(learnerRow.LearnerName, contestRow.LearnerName)) < 0,
                        "score" => (asc ? Nullable.Compare(contestRow.Score, learnerRow.Score) : Nullable.Compare(learnerRow.Score, contestRow.Score)) < 0,
                        _ => (asc ? Nullable.Compare(contestRow.LastSubmittedAt, learnerRow.LastSubmittedAt) : Nullable.Compare(learnerRow.LastSubmittedAt, contestRow.LastSubmittedAt)) < 0,
                    })))
                    return new InstituteNextSubmissionDto { SubmissionId = contestRow.SubmissionId, Source = InstituteSubmissionSources.Contest };
            }
        }

        var nextId = await InstituteSubmissionAccess.ApplySort(scoped, request.SortBy, request.SortDirection)
            .Select(x => (Guid?)x.Id)
            .FirstOrDefaultAsync(ct);

        return new InstituteNextSubmissionDto
        {
            SubmissionId = nextId,
            Source = nextId.HasValue ? InstituteSubmissionSources.LearnerWork : null,
        };
    }
}

public sealed class GetInstituteSubmissionDetailHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    IInstituteContestSubmissionRepository contestSubmissions,
    IInstituteContestProblemTestCaseRepository contestTestCases,
    ICohortMentorRepository cohortMentors,
    ICourseResourceRepository resources,
    UserContext user,
    IStringLocalizer localizer)
    : IRequestHandler<GetInstituteSubmissionDetailQuery, ErrorOr<InstituteSubmissionDetailDto>>
{
    public async Task<ErrorOr<InstituteSubmissionDetailDto>> Handle(GetInstituteSubmissionDetailQuery request, CancellationToken ct)
    {
        IQueryable<LearnerSubmission>? scoped = null;
        InstituteSubmissionRowDto? summary = null;
        if (string.Equals(request.Source, InstituteSubmissionSources.LearnerWork, StringComparison.OrdinalIgnoreCase))
        {
            scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
            if (scoped == null)
                return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");
            summary = await scoped.Where(x => x.Id == request.SubmissionId)
                .Select(InstituteSubmissionAccess.RowProjection).FirstOrDefaultAsync(ct);
        }
        else if (!string.Equals(request.Source, InstituteSubmissionSources.Contest, StringComparison.OrdinalIgnoreCase))
        {
            return Error.Validation(ErrorCodes.Validation.InvalidFormat, "Unsupported submission source.");
        }

        if (string.Equals(request.Source, InstituteSubmissionSources.Contest, StringComparison.OrdinalIgnoreCase))
        {
            var scopedContests = await InstituteSubmissionAccess.ScopeContestSubmissionsAsync(users, contestSubmissions, user.UserId, ct);
            if (scopedContests == null)
                return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have access to institute submissions.");
            else
            {
                var contestSub = await scopedContests
                    .AsNoTracking()
                    .Include(x => x.Contest)
                    .Include(x => x.Problem)
                    .Include(x => x.Participant)
                    .FirstOrDefaultAsync(x => x.Id == request.SubmissionId, ct);

                if (contestSub != null)
                {
                    var learnerAccount = await users.Get()
                        .AsNoTracking()
                        .Where(u => u.Id == contestSub.UserId)
                        .Select(u => new { u.UserName, u.Email })
                        .FirstOrDefaultAsync(ct);

                    var problemCases = await contestTestCases.Get()
                        .AsNoTracking()
                        .Where(tc => tc.ProblemId == contestSub.ProblemId && !tc.IsDeleted)
                        .OrderBy(tc => tc.OrderIndex)
                        .ToListAsync(ct);

                    var isAccepted = string.Equals(contestSub.Verdict, "Accepted", StringComparison.OrdinalIgnoreCase);

                    List<InstituteSubmissionTestResultDto> testResults;
                    int? passedCount;

                    var recordedResults = ParseContestTestResults(contestSub.TestResultsJson);
                    if (recordedResults?.Results is { Count: > 0 })
                    {
                        var byId = recordedResults.Results.ToDictionary(r => r.TestCaseId, StringComparer.OrdinalIgnoreCase);
                        testResults = problemCases.Select((tc, idx) =>
                        {
                            byId.TryGetValue(tc.Id.ToString(), out var rec);
                            return new InstituteSubmissionTestResultDto
                            {
                                Name = string.IsNullOrWhiteSpace(tc.Title) ? $"Case #{idx + 1}" : tc.Title,
                                Passed = rec?.Passed,
                                Verdict = rec?.Verdict,
                                RuntimeMs = rec?.RuntimeMs ?? contestSub.RuntimeMs,
                                IsHidden = tc.IsHidden,
                                Input = tc.IsHidden ? "(hidden)" : (tc.Input ?? string.Empty),
                                ExpectedOutput = tc.IsHidden ? "(hidden)" : tc.ExpectedOutput,
                                ActualOutput = tc.IsHidden
                                    ? "(hidden)"
                                    : (!string.IsNullOrWhiteSpace(rec?.ActualOutput)
                                        ? rec.ActualOutput
                                        : rec?.Verdict ?? "Not recorded"),
                            };
                        }).ToList();
                        passedCount = testResults.All(t => t.Passed.HasValue)
                            ? testResults.Count(t => t.Passed == true)
                            : null;
                    }
                    else
                    {
                        // A total score cannot reveal which individual cases passed. Only an
                        // Accepted verdict proves that every case passed; for partial or failed
                        // legacy submissions the individual result is unknown until rejudged.
                        passedCount = isAccepted ? problemCases.Count : null;

                        testResults = problemCases.Select((tc, idx) => new InstituteSubmissionTestResultDto
                        {
                            Name = string.IsNullOrWhiteSpace(tc.Title) ? $"Case #{idx + 1}" : tc.Title,
                            Passed = isAccepted ? true : null,
                            Verdict = isAccepted ? "Accepted" : null,
                            RuntimeMs = contestSub.RuntimeMs,
                            IsHidden = tc.IsHidden,
                            Input = tc.IsHidden ? "(hidden)" : (tc.Input ?? string.Empty),
                            ExpectedOutput = tc.IsHidden ? "(hidden)" : tc.ExpectedOutput,
                            ActualOutput = isAccepted
                                ? (tc.IsHidden ? "(hidden)" : tc.ExpectedOutput)
                                : (tc.IsHidden ? "(hidden)" : "Not recorded"),
                        }).ToList();
                    }

                    var reviewHistory = new List<InstituteSubmissionReviewHistoryDto>();
                    if (contestSub.UpdatedBy.HasValue && contestSub.UpdatedAt.HasValue)
                    {
                        var reviewerName = await users.Get()
                            .AsNoTracking()
                            .Where(u => u.Id == contestSub.UpdatedBy.Value)
                            .Select(u => u.UserName)
                            .FirstOrDefaultAsync(ct);

                        reviewHistory.Add(new InstituteSubmissionReviewHistoryDto
                        {
                            Id = contestSub.Id,
                            AttemptId = contestSub.Id,
                            Action = "Graded",
                            Score = contestSub.Score,
                            MaxPoints = contestSub.Problem?.Points ?? 100,
                            ReviewerName = reviewerName ?? "Reviewer",
                            ReviewedAt = contestSub.UpdatedAt.Value,
                            IsLegacyOrigin = false,
                        });
                    }

                    var contestSummary = new InstituteSubmissionRowDto
                    {
                        SubmissionId = contestSub.Id,
                        Source = InstituteSubmissionSources.Contest,
                        LearnerId = contestSub.UserId,
                        LearnerName = contestSub.Participant?.StudentNameSnapshot ?? learnerAccount?.UserName ?? "Participant",
                        LearnerEmail = learnerAccount?.Email ?? string.Empty,
                        RollNumber = contestSub.Participant?.RollNumberSnapshot,
                        CohortId = null,
                        ProgrammeCourseId = contestSub.ContestId,
                        CourseCode = contestSub.Contest?.Code ?? string.Empty,
                        CourseTitle = contestSub.Contest?.Title ?? string.Empty,
                        BatchName = contestSub.Participant?.SectionSnapshot ?? string.Empty,
                        Semester = 0,
                        WorkItemId = contestSub.ProblemId,
                        WorkItemCode = contestSub.ProblemCodeSnapshot,
                        WorkItemTitle = contestSub.ProblemTitleSnapshot,
                        WorkItemType = "Contest",
                        Status = contestSub.Verdict == "Pending" ? "Submitted" : "Graded",
                        AttemptCount = 1,
                        CountedAttemptId = contestSub.Id,
                        IsLate = false,
                        LastSubmittedAt = contestSub.SubmittedAtUtc,
                        Score = contestSub.Verdict == "Pending" ? null : contestSub.Score,
                        MaxPoints = contestSub.Problem?.Points ?? 100,
                        GradedAt = contestSub.Verdict == "Pending" ? null : (contestSub.UpdatedAt ?? contestSub.SubmittedAtUtc),
                        IsEdited = contestSub.UpdatedBy != null,
                        RuntimeMs = contestSub.RuntimeMs,
                    };

                    return new InstituteSubmissionDetailDto
                    {
                        Summary = contestSummary,
                        Version = (contestSub.UpdatedAt ?? contestSub.CreatedAt).Ticks.ToString(System.Globalization.CultureInfo.InvariantCulture),
                        CountedAttemptId = contestSub.Id,
                        ReviewedAttemptId = contestSub.Id,
                        Brief = new InstituteSubmissionBriefDto
                        {
                            Title = contestSub.ProblemTitleSnapshot,
                            Content = string.IsNullOrWhiteSpace(contestSub.Problem?.Description)
                                ? string.Empty
                                : new HtmlSanitizer().Sanitize(contestSub.Problem.Description),
                            ContentFormat = "markdown",
                            DueAt = contestSub.Contest?.EndAtUtc,
                            Files = [],
                        },
                        ReviewHistory = reviewHistory,
                        Attempts =
                        [
                            new InstituteSubmissionAttemptDto
                            {
                                AttemptId = contestSub.Id,
                                AttemptNumber = 1,
                                Kind = "Code",
                                SubmittedAt = contestSub.SubmittedAtUtc,
                                IsLate = false,
                                Language = contestSub.Language,
                                SourceCode = contestSub.SourceCode,
                                TestsPassed = passedCount,
                                TestsTotal = problemCases.Count,
                                AutoScore = recordedResults?.AutoScore ?? (contestSub.UpdatedBy == null ? contestSub.Score : null),
                                ExecutionTimeMs = contestSub.RuntimeMs,
                                TestResults = testResults,
                                IsCountedForGrade = true,
                            },
                        ],
                    };
                }
            }

            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");
        }

        if (summary == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        var sub = await scoped!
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
                localizer[ErrorCodes.Submission.CountedAttemptInvariant]);
        }

        var countedAttemptId = countedAttempts.FirstOrDefault()?.Id ?? Guid.Empty;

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
            DownloadUrl = null,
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

    private sealed record RecordedContestTestResult(
        string TestCaseId,
        bool Passed,
        string? Verdict,
        int? RuntimeMs,
        string? ActualOutput,
        string? ErrorOutput,
        bool IsHidden);

    private sealed record ContestTestResultsEnvelope(int? AutoScore, List<RecordedContestTestResult>? Results);

    private static ContestTestResultsEnvelope? ParseContestTestResults(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try
        {
            var options = new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true };
            if (json.TrimStart().StartsWith("[", StringComparison.Ordinal))
                return new ContestTestResultsEnvelope(null, System.Text.Json.JsonSerializer.Deserialize<List<RecordedContestTestResult>>(json, options));
            return System.Text.Json.JsonSerializer.Deserialize<ContestTestResultsEnvelope>(json, options);
        }
        catch
        {
            return null;
        }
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
        if (!string.Equals(request.Source, InstituteSubmissionSources.LearnerWork, StringComparison.OrdinalIgnoreCase))
            return Error.NotFound(ErrorCodes.Submission.NotFound, "This submission source does not provide downloadable attempts.");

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
        if (!string.Equals(request.Source, InstituteSubmissionSources.LearnerWork, StringComparison.OrdinalIgnoreCase))
            return Error.NotFound(ErrorCodes.Submission.NotFound, "This submission source does not provide downloadable brief files.");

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
