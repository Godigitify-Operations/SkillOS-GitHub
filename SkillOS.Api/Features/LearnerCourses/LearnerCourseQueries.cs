using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Shared;
using SkillOS.Api.Features.LearnerSubmissions;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.LearnerCourses;

public sealed class GetAcademicContextHandler(LearnerCourseAccessService access) : IRequestHandler<GetAcademicContext, ErrorOr<AcademicContext>>
{
    public Task<ErrorOr<AcademicContext>> Handle(GetAcademicContext request, CancellationToken ct) => access.ResolveAsync(ct);
}

public sealed class GetLearnerCoursesHandler(
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config,
    IStringLocalizer localizer)
    : IRequestHandler<GetLearnerCourses, ErrorOr<LearnerCoursesDto>>
{
    public async Task<ErrorOr<LearnerCoursesDto>> Handle(GetLearnerCourses request, CancellationToken ct)
    {
        var resolved = await access.ResolveAsync(ct);
        if (resolved.IsError) return resolved.Errors;
        var c = resolved.Value;
        if ((request.Semester.HasValue && request.Semester != c.Semester) ||
            (request.ProgrammeId.HasValue && request.ProgrammeId != c.ProgrammeId) ||
            (request.UniversityId.HasValue && request.UniversityId != c.UniversityId))
            return Error.Forbidden(ErrorCodes.LearnerCourse.SemesterLocked, localizer[ErrorCodes.LearnerCourse.SemesterLocked]);
        var query = access.Courses(c);
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = $"%{request.Search.Trim()}%";
            query = query.Where(x => EF.Functions.ILike(x.Course!.Title, term) || EF.Functions.ILike(x.CourseCode, term));
        }
        var projected = query.ProjectToType<UniversityCourseSummaryDto>();
        var desc = request.SortDirection == "desc";
        var sorted = request.SortBy?.ToLowerInvariant() switch
        {
            "title" => desc ? projected.OrderByDescending(x => x.Title) : projected.OrderBy(x => x.Title),
            "averagerating" or "rating" => desc ? projected.OrderByDescending(x => x.AverageRating) : projected.OrderBy(x => x.AverageRating),
            "totalhours" or "hours" => desc ? projected.OrderByDescending(x => x.TotalHours) : projected.OrderBy(x => x.TotalHours),
            _ => projected.OrderBy(x => x.DisplayOrder).ThenBy(x => x.Title)
        };
        var page = Math.Max(1, request.Page);
        var size = Math.Clamp(request.PageSize, 1, 100);
        var count = await projected.CountAsync(ct);
        var items = await sorted.ThenBy(x => x.Id).Skip((page - 1) * size).Take(size).ToListAsync(ct);
        foreach (var item in items) item.ThumbnailUrl = CourseMediaHelper.ResolveBlobUrl(storage, config.Storage.PublicContainer, item.ThumbnailUrl);
        return new LearnerCoursesDto
        {
            UniversityId = c.UniversityId, UniversityName = c.UniversityName,
            UniversityLogoUrl = CourseMediaHelper.ResolveBlobUrl(storage, config.Storage.PublicContainer, c.UniversityLogo),
            ProgrammeId = c.ProgrammeId, ProgrammeName = c.ProgrammeName, CohortId = c.CohortId, BatchName = c.BatchName,
            AllowedSemester = c.Semester, AvailableSemesters = [c.Semester], ConfiguredSemesters = c.Semesters,
            Programmes = [new ProgrammeOptionDto { Id = c.ProgrammeId, Name = c.ProgrammeName, CourseCount = count }],
            Items = new PagedResult<UniversityCourseSummaryDto> { Page = page, PageSize = size, TotalCount = count, Items = items }
        };
    }
}

public sealed class GetLearnerCourseHandler(
    ICourseDetailRepository courses,
    ILearnerLectureProgressRepository lectureProgress,
    ICourseLabRepository labsRepo,
    ICourseAssignmentRepository assignmentsRepo,
    ILearnerSubmissionRepository submissionsRepo,
    ICourseResourceRepository resourcesRepo,
    ICourseAnnouncementRepository announcementsRepo,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config) : IRequestHandler<GetLearnerCourse, ErrorOr<LearnerCourseDto>>
{
    public async Task<ErrorOr<LearnerCourseDto>> Handle(GetLearnerCourse request, CancellationToken ct)
    {
        var resolved = await access.ResolveCourseAccessBySlugAsync(request.Slug, ct);
        if (resolved.IsError) return resolved.Errors;
        var courseAccess = resolved.Value;
        var course = await courses.Get().AsSplitQuery()
            .Include(x => x.Instructor).Include(x => x.Highlights.Where(y => y.IsActive))
            .Include(x => x.Modules.Where(y => y.IsActive)).ThenInclude(x => x.Lectures.Where(y => y.IsActive))
            .FirstAsync(x => x.Id == courseAccess.CourseId, ct);
        var dto = course.Adapt<CourseDetailsDto>();
        if (courseAccess.ProgrammeCourseId.HasValue)
        {
            dto.IsUniversityCourse = true;
            dto.UniversityName = courseAccess.UniversityName;
            dto.ProgrammeName = courseAccess.ProgrammeName;
            dto.Semester = courseAccess.Semester;
            dto.CourseCode = courseAccess.CourseCode;
            dto.Credits = courseAccess.Credits;
        }
        else
        {
            dto.IsUniversityCourse = false;
        }
        CourseMediaHelper.ResolveCourseDetailsUrls(storage, config.Storage.PublicContainer, dto);
        // All playback, including previews in the learning view, goes through the authorized endpoint.
        foreach (var lesson in dto.Modules.SelectMany(x => x.Lessons)) lesson.VideoUrl = null;
        var modules = course.Modules.OrderBy(x => x.OrderIndex).ThenBy(x => x.Id).ToList();
        var moduleIds = modules.Select(x => x.Id).ToArray();
        var lectureIds = modules.SelectMany(x => x.Lectures).Select(x => x.Id).ToArray();
        var progress = await lectureProgress.Get()
            .Where(x => x.LearnerId == courseAccess.LearnerId && x.ProgrammeCourseId == courseAccess.ProgrammeCourseId && x.IsActive && lectureIds.Contains(x.LectureId)).ToListAsync(ct);
        var learning = new CourseLearningDto
        {
            LessonStates = progress.ToDictionary(x => x.LectureId, x => x.Status == LectureProgressStatus.Completed ? "watched" : "in-progress"),
            Positions = progress.ToDictionary(x => x.LectureId, x => x.LastPositionSeconds)
        };
        var resume = progress.OrderByDescending(x => x.LastAccessedAt).FirstOrDefault();
        if (resume != null) learning.Resume = new { LessonId = resume.LectureId, Position = $"{resume.LastPositionSeconds / 60}:{resume.LastPositionSeconds % 60:00}" };
        var sanitizer = new Ganss.Xss.HtmlSanitizer();
        var now = DateTime.UtcNow;
        var labs = await labsRepo.Get()
            .Include(x => x.TestCases.Where(t => t.IsActive))
            .Where(x => moduleIds.Contains(x.ModuleId) && x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents && (!x.LectureId.HasValue || lectureIds.Contains(x.LectureId.Value)))
            .OrderBy(x => x.OrderIndex).ToListAsync(ct);
        var assignments = await assignmentsRepo.Get().Where(x => moduleIds.Contains(x.ModuleId) && x.IsActive &&
            x.Visibility == ContentVisibility.VisibleToStudents && (!x.LectureId.HasValue || lectureIds.Contains(x.LectureId.Value)))
            .OrderBy(x => x.OrderIndex).ToListAsync(ct);
        var submissions = await submissionsRepo.Get()
            .Include(x => x.Attempts.Where(a => a.IsActive))
            .Where(x => x.LearnerId == courseAccess.LearnerId && x.ProgrammeCourseId == courseAccess.ProgrammeCourseId && x.IsActive)
            .ToListAsync(ct);
        var labSubmissions = submissions.Where(x => x.CourseLabId.HasValue).ToDictionary(x => x.CourseLabId!.Value);
        var asgSubmissions = submissions.Where(x => x.CourseAssignmentId.HasValue).ToDictionary(x => x.CourseAssignmentId!.Value);
        learning.Items.AddRange(labs.Select(x =>
        {
            var sub = labSubmissions.GetValueOrDefault(x.Id);
            var latestAttempt = sub?.Attempts.OrderByDescending(a => a.AttemptNumber).FirstOrDefault();
            return SubmissionMapper.MapLabItem(
                x, course.Id, SubmissionMapper.FormatModuleLabel(modules, x.ModuleId),
                sub, latestAttempt, x.TestCases.Count, sanitizer, now);
        }));
        learning.Items.AddRange(assignments.Select(x =>
            SubmissionMapper.MapAssignmentItem(
                x, course.Id, SubmissionMapper.FormatModuleLabel(modules, x.ModuleId),
                asgSubmissions.GetValueOrDefault(x.Id), sanitizer, now)));
        var resources = await resourcesRepo.Get().Where(x => x.CourseId == course.Id && x.IsActive &&
            (!x.ModuleId.HasValue || moduleIds.Contains(x.ModuleId.Value)) && (!x.LectureId.HasValue || lectureIds.Contains(x.LectureId.Value)))
            .OrderBy(x => x.OrderIndex).ToListAsync(ct);
        learning.Resources = resources.Select(x => new LearningResourceDto(x.Id,
            x.ModuleId.HasValue ? modules.FindIndex(m => m.Id == x.ModuleId) + 1 : null,
            x.ResourceType == AttachmentType.ExternalUrl ? "LINK" : x.ResourceType == AttachmentType.Video ? "VID" :
                x.ResourceUrl.Split('?')[0].EndsWith(".pptx", StringComparison.OrdinalIgnoreCase) ? "PPT" : "PDF",
            x.Title, x.FileSizeBytes.HasValue ? $"{Math.Ceiling(x.FileSizeBytes.Value / 1024d)} KB" : x.ResourceType.ToString())).ToList();
        learning.Announcements = courseAccess.ProgrammeCourseId.HasValue
            ? await AnnouncementQueries.Read(announcementsRepo, courseAccess.ProgrammeCourseId.Value).ToListAsync(ct)
            : [];
        return new LearnerCourseDto(dto, learning, courseAccess.ProgrammeCourseId ?? Guid.Empty);
    }
}

internal static class AnnouncementQueries
{
    public static IQueryable<AnnouncementDto> Read(ICourseAnnouncementRepository announcements, Guid mappingId) => announcements.Get()
        .Where(x => x.ProgrammeCourseId == mappingId && x.IsActive && x.IsPublished && x.PublishedAt != null && x.PublishedAt <= DateTime.UtcNow)
        .OrderByDescending(x => x.IsPinned).ThenByDescending(x => x.PublishedAt)
        .Select(x => new AnnouncementDto(x.Id, x.AuthorUser != null ? x.AuthorUser.UserName : "Instructor", x.PublishedAt, x.IsPinned, x.Title, x.Body));
}
public sealed class GetCourseAnnouncementsHandler(ICourseAnnouncementRepository announcements, LearnerCourseAccessService access)
    : IRequestHandler<GetCourseAnnouncements, ErrorOr<List<AnnouncementDto>>>
{
    public async Task<ErrorOr<List<AnnouncementDto>>> Handle(GetCourseAnnouncements request, CancellationToken ct)
    {
        var context = await access.ResolveAsync(ct);
        if (context.IsError) return context.Errors;
        var mapping = await access.Courses(context.Value).FirstOrDefaultAsync(x => x.Course!.Slug == request.Slug.Trim().ToLower(), ct);
        if (mapping == null) return LearnerCourseAccessService.NotFound();
        return await AnnouncementQueries.Read(announcements, mapping.Id).ToListAsync(ct);
    }
}

public sealed class GetEnrolledCoursesHandler(
    LearnerCourseAccessService access,
    ILearnerCourseEnrollmentRepository enrollments,
    IBlobStorageService storage,
    AppConfiguration config)
    : IRequestHandler<GetEnrolledCourses, ErrorOr<List<CourseSummaryDto>>>
{
    public async Task<ErrorOr<List<CourseSummaryDto>>> Handle(GetEnrolledCourses request, CancellationToken ct)
    {
        var learnerResult = await access.ResolveLearnerAsync(ct);
        if (learnerResult.IsError) return learnerResult.Errors;

        var items = await enrollments.Get()
            .AsNoTracking()
            .Where(x => x.LearnerId == learnerResult.Value.Id && x.IsActive &&
                x.Course != null && x.Course.IsActive && x.Course.IsPublished)
            .OrderByDescending(x => x.EnrolledAt)
            .Select(x => x.Course!)
            .ProjectToType<CourseSummaryDto>()
            .ToListAsync(ct);

        foreach (var item in items)
        {
            item.ThumbnailUrl = CourseMediaHelper.ResolveBlobUrl(storage, config.Storage.PublicContainer, item.ThumbnailUrl);
        }

        return items;
    }
}

public sealed class GetLearningProgressSummaryHandler(
    LearnerCourseAccessService access,
    ILearnerLectureProgressRepository lectureProgress,
    ILearnerCourseEnrollmentRepository enrollments,
    ICourseAssignmentRepository assignmentsRepo)
    : IRequestHandler<GetLearningProgressSummary, ErrorOr<LearningProgressSummaryDto>>
{
    public async Task<ErrorOr<LearningProgressSummaryDto>> Handle(
        GetLearningProgressSummary request,
        CancellationToken ct)
    {
        var learnerResult = await access.ResolveLearnerAsync(ct);
        if (learnerResult.IsError) return learnerResult.Errors;
        var learner = learnerResult.Value;

        var semesterCoursesInfo = new List<(Guid ProgrammeCourseId, Guid CourseId, string Slug, string Title, string CourseCode, int LectureCount)>();
        var academic = await access.ResolveAcademicContextAsync(learner, ct);
        if (!academic.IsError)
        {
            var rawCourses = await access.Courses(academic.Value)
                .Select(x => new
                {
                    x.Id,
                    CourseId = x.CourseId!.Value,
                    x.Course!.Slug,
                    x.Course.Title,
                    x.CourseCode,
                    LectureCount = x.Course.Modules
                        .Where(m => !m.IsDeleted && m.IsActive)
                        .SelectMany(m => m.Lectures.Where(l => !l.IsDeleted && l.IsActive))
                        .Count(),
                })
                .ToListAsync(ct);

            semesterCoursesInfo = rawCourses
                .Select(x => (x.Id, x.CourseId, x.Slug, x.Title, x.CourseCode, x.LectureCount))
                .ToList();
        }

        var totalSemesterCourses = semesterCoursesInfo.Count;
        var now = DateTime.UtcNow;
        var windowStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc).AddMonths(-5);

        var progressRows = await lectureProgress.Get()
            .AsNoTracking()
            .Where(p => p.LearnerId == learner.Id && !p.IsDeleted && p.IsActive)
            .Select(p => new
            {
                p.ProgrammeCourseId,
                p.Status,
                p.FurthestPositionSeconds,
                p.LastAccessedAt,
            })
            .ToListAsync(ct);

        var enrollmentRows = await enrollments.Get()
            .AsNoTracking()
            .Where(e => e.LearnerId == learner.Id && !e.IsDeleted && e.IsActive)
            .Select(e => new { e.CourseId, e.CompletedAt })
            .ToListAsync(ct);

        var semesterCourseProgress = new List<SemesterCourseProgressDto>(semesterCoursesInfo.Count);
        var completedSemesterCourses = 0;
        foreach (var sc in semesterCoursesInfo)
        {
            var rows = progressRows.Where(p => p.ProgrammeCourseId == sc.ProgrammeCourseId).ToList();
            var completedLectures = rows.Count(p => p.Status == LectureProgressStatus.Completed);
            var status = sc.LectureCount > 0 && completedLectures >= sc.LectureCount
                ? "Completed"
                : rows.Count > 0
                    ? "In Progress"
                    : "Pending";
            if (status == "Completed") completedSemesterCourses++;
            semesterCourseProgress.Add(new SemesterCourseProgressDto(
                sc.ProgrammeCourseId,
                sc.Slug,
                sc.Title,
                sc.CourseCode,
                status));
        }

        int coursesInProgress;
        if (totalSemesterCourses > 0)
        {
            var semesterSet = semesterCoursesInfo.Select(s => s.ProgrammeCourseId).ToHashSet();
            coursesInProgress = progressRows
                .Where(p => p.ProgrammeCourseId.HasValue && semesterSet.Contains(p.ProgrammeCourseId.Value))
                .Select(p => p.ProgrammeCourseId!.Value)
                .Distinct()
                .Count();
        }
        else
        {
            totalSemesterCourses = enrollmentRows.Count;
            coursesInProgress = enrollmentRows.Count(e => e.CompletedAt == null);
            completedSemesterCourses = enrollmentRows.Count(e => e.CompletedAt != null);
        }

        var progressPercent = totalSemesterCourses > 0
            ? (int)Math.Round(100.0 * coursesInProgress / totalSemesterCourses)
            : 0;

        var certificatesEarned = enrollmentRows.Count(e => e.CompletedAt != null);

        var totalSeconds = progressRows
            .Where(p => p.LastAccessedAt >= windowStart)
            .Sum(p => (long)Math.Max(0, p.FurthestPositionSeconds));
        var learningHours = Math.Round(totalSeconds / 3600.0, 1);

        var monthlyHours = new List<MonthlyLearningHoursDto>(6);
        for (var i = 0; i < 6; i++)
        {
            var monthStart = windowStart.AddMonths(i);
            var monthEnd = monthStart.AddMonths(1);
            var seconds = progressRows
                .Where(p => p.LastAccessedAt >= monthStart && p.LastAccessedAt < monthEnd)
                .Sum(p => (long)Math.Max(0, p.FurthestPositionSeconds));
            monthlyHours.Add(new MonthlyLearningHoursDto(
                monthStart.ToString("MMM", System.Globalization.CultureInfo.InvariantCulture),
                Math.Round(seconds / 3600.0, 1)));
        }

        var courseIdList = semesterCoursesInfo.Select(s => s.CourseId).Distinct().ToList();
        var upcomingDeadlines = courseIdList.Count == 0
            ? new List<UpcomingDeadlineDto>()
            : await assignmentsRepo.Get()
                .AsNoTracking()
                .Where(a => !a.IsDeleted
                         && a.IsActive
                         && a.Visibility == ContentVisibility.VisibleToStudents
                         && a.DueDate != null
                         && a.DueDate >= now
                         && a.Module != null
                         && courseIdList.Contains(a.Module.CourseId))
                .OrderBy(a => a.DueDate)
                .Take(3)
                .Select(a => new UpcomingDeadlineDto(
                    a.Id,
                    a.Title,
                    "Assignment",
                    a.DueDate!.Value,
                    a.Module!.Course!.Slug))
                .ToListAsync(ct);

        return new LearningProgressSummaryDto(
            coursesInProgress,
            totalSemesterCourses,
            progressPercent,
            certificatesEarned,
            learningHours,
            monthlyHours,
            completedSemesterCourses,
            semesterCourseProgress,
            upcomingDeadlines);
    }
}
