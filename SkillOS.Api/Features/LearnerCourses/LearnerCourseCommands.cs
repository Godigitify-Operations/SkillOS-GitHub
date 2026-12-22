using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;
namespace SkillOS.Api.Features.LearnerCourses;

internal static class LearnerMedia
{
    public static bool IsExternalUrl(IBlobStorageService storage, AppConfiguration config, string raw)
    {
        if (!Uri.TryCreate(raw.Trim(), UriKind.Absolute, out var uri) || (uri.Scheme != "https" && uri.Scheme != "http"))
            return false;
        if (storage.IsConfigured)
        {
            var probeUri = storage.GetPublicUrl(config.Storage.PublicContainer, "probe");
            if (string.Equals(uri.Host, probeUri.Host, StringComparison.OrdinalIgnoreCase))
                return false;
        }
        return true;
    }

    public static ErrorOr<MediaLinkDto> Link(IBlobStorageService storage, AppConfiguration config, IStringLocalizer localizer, string? raw, bool external = false)
    {
        if (string.IsNullOrWhiteSpace(raw)) return Error.NotFound(ErrorCodes.LearnerCourse.MediaMissing, localizer[ErrorCodes.LearnerCourse.MediaMissing]);
        if (external)
        {
            if (!Uri.TryCreate(raw, UriKind.Absolute, out var uri) || (uri.Scheme != "https" && uri.Scheme != "http"))
                return Error.Validation(ErrorCodes.LearnerCourse.InvalidLink, localizer[ErrorCodes.LearnerCourse.InvalidLink]);
            return new MediaLinkDto(uri.ToString());
        }
        if (!storage.IsConfigured) return Error.Failure(ErrorCodes.LearnerCourse.StorageUnavailable, localizer[ErrorCodes.LearnerCourse.StorageUnavailable]);
        var location = CourseBlobUrlHelper.TryExtractBlobLocation(storage, config.Storage.PublicContainer, config.Storage.PrivateContainer, raw);
        // Fail closed for public or external video/file URLs. Admin must move these to private storage.
        if (location == null || location.Value.Container == config.Storage.PublicContainer)
            return Error.Validation(ErrorCodes.LearnerCourse.PrivateMediaRequired, localizer[ErrorCodes.LearnerCourse.PrivateMediaRequired]);
        return new MediaLinkDto(storage.GenerateReadSasUrl(location.Value.Container, location.Value.BlobKey).Url.ToString());
    }
}
public sealed class GetLecturePlaybackHandler(
    ICourseCurriculumLectureRepository lectures,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config,
    IStringLocalizer localizer) : IRequestHandler<GetLecturePlayback, ErrorOr<MediaLinkDto>>
{
    public async Task<ErrorOr<MediaLinkDto>> Handle(GetLecturePlayback request, CancellationToken ct)
    {
        var allowedResult = await access.ResolveAllowedCoursesAsync(ct);
        if (allowedResult.IsError) return allowedResult.Errors;
        var allowed = allowedResult.Value.CourseIds;
        var lecture = await lectures.Get().FirstOrDefaultAsync(x =>
            x.Id == request.LectureId && x.IsActive && x.Module != null && x.Module.IsActive && allowed.Contains(x.Module.CourseId), ct);
        if (lecture == null) return LearnerCourseAccessService.NotFound(localizer);
        var isExternal = !string.IsNullOrWhiteSpace(lecture.VideoBlob) && LearnerMedia.IsExternalUrl(storage, config, lecture.VideoBlob);
        return LearnerMedia.Link(storage, config, localizer, lecture.VideoBlob, external: isExternal);
    }
}
public sealed class GetResourceDownloadHandler(
    ICourseResourceRepository resources,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config,
    IStringLocalizer localizer) : IRequestHandler<GetResourceDownload, ErrorOr<MediaLinkDto>>
{
    public async Task<ErrorOr<MediaLinkDto>> Handle(GetResourceDownload request, CancellationToken ct)
    {
        var allowedResult = await access.ResolveAllowedCoursesAsync(ct);
        if (allowedResult.IsError) return allowedResult.Errors;
        var allowed = allowedResult.Value.CourseIds;
        var resource = await resources.Get().FirstOrDefaultAsync(x => x.Id == request.ResourceId && x.IsActive &&
            allowed.Contains(x.CourseId) && (!x.ModuleId.HasValue || (x.Module != null && x.Module.IsActive && x.Module.CourseId == x.CourseId)) &&
            (!x.LectureId.HasValue || (x.Lecture != null && x.Lecture.IsActive && x.Lecture.Module != null && x.Lecture.Module.IsActive &&
                x.Lecture.Module.CourseId == x.CourseId && x.Lecture.ModuleId == x.ModuleId)), ct);
        if (resource == null) return LearnerCourseAccessService.NotFound(localizer);
        return LearnerMedia.Link(storage, config, localizer, resource.ResourceUrl, resource.ResourceType == AttachmentType.ExternalUrl);
    }
}
public sealed class SaveLectureProgressHandler(
    ICourseCurriculumLectureRepository lectures,
    ILearnerLectureProgressRepository lectureProgress,
    LearnerCourseAccessService access,
    SkillGraphCourseCompletionService skillGraphCompletion,
    IBlobStorageService storage,
    AppConfiguration config,
    UserContext user,
    IStringLocalizer localizer,
    ILogger<SaveLectureProgressHandler> logger)
    : IRequestHandler<SaveLectureProgress, ErrorOr<ProgressDto>>
{
    public async Task<ErrorOr<ProgressDto>> Handle(SaveLectureProgress request, CancellationToken ct)
    {
        if (request.PositionSeconds < 0 || request.PositionSeconds > 604800)
            return Error.Validation(ErrorCodes.LearnerCourse.InvalidPosition, localizer[ErrorCodes.LearnerCourse.InvalidPosition]);
        var lecture = await lectures.Get().Include(x => x.Module)
            .FirstOrDefaultAsync(x => x.Id == request.LectureId && x.IsActive && x.Module != null && x.Module.IsActive, ct);
        if (lecture == null) return LearnerCourseAccessService.NotFound(localizer);
        var courseAccessResult = await access.ResolveCourseAccessByCourseIdAsync(lecture.Module!.CourseId, ct);
        if (courseAccessResult.IsError) return courseAccessResult.Errors;
        var courseAccess = courseAccessResult.Value;
        // Embedded/external videos (e.g. YouTube iframes) don't emit playback position events,
        // so allow explicit completion without requiring PositionSeconds to match DurationSeconds.
        var isExternal = !string.IsNullOrWhiteSpace(lecture.VideoBlob) && LearnerMedia.IsExternalUrl(storage, config, lecture.VideoBlob);
        if (lecture.DurationSeconds.HasValue && (request.PositionSeconds > lecture.DurationSeconds.Value + 2 ||
            (!isExternal && request.Completed && request.PositionSeconds < lecture.DurationSeconds.Value - 2)))
            return Error.Validation(ErrorCodes.LearnerCourse.InvalidPosition, localizer[ErrorCodes.LearnerCourse.InvalidPosition]);
        var clampedPosition = isExternal && request.Completed && lecture.DurationSeconds.HasValue
            ? lecture.DurationSeconds.Value
            : (lecture.DurationSeconds.HasValue ? Math.Min(request.PositionSeconds, lecture.DurationSeconds.Value) : request.PositionSeconds);
        var progress = await lectureProgress.UpsertProgressAsync(
            courseAccess.LearnerId, courseAccess.ProgrammeCourseId, lecture.Id, user.UserId,
            clampedPosition, request.Completed, DateTime.UtcNow, ct);
        if (!courseAccess.ProgrammeCourseId.HasValue && request.Completed)
        {
            try
            {
                await skillGraphCompletion.TryRecordCompletionAndSyncSkillGraphAsync(
                    courseAccess.LearnerId, lecture.Module!.CourseId, ct);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(
                    ex,
                    "Failed to sync Skill Graph after lecture {LectureId} completion for learner {LearnerId}",
                    lecture.Id,
                    courseAccess.LearnerId);
            }
        }
        return new ProgressDto(progress.Status == LectureProgressStatus.Completed ? "watched" : "in-progress", progress.LastPositionSeconds);
    }
}
public sealed class SaveCourseAnnouncementHandler(
    IProgrammeCourseRepository programmeCourses,
    ICourseAnnouncementRepository announcements,
    IUserRepository users,
    IInstructorBatchScope instructorBatchScope,
    UserContext user,
    IStringLocalizer localizer)
    : IRequestHandler<SaveCourseAnnouncement, ErrorOr<Guid>>
{
    public async Task<ErrorOr<Guid>> Handle(SaveCourseAnnouncement request, CancellationToken ct)
    {
        var mapping = await programmeCourses.Get().Include(x => x.Cohort).Include(x => x.Programme)
            .FirstOrDefaultAsync(x => x.Id == request.ProgrammeCourseId && x.IsActive && x.CohortId != null && x.CourseId != null, ct);
        if (mapping?.Cohort == null || mapping.Programme == null || mapping.Cohort.ProgrammeId != mapping.ProgrammeId || mapping.Cohort.UniversityId != mapping.Programme.UniversityId)
            return LearnerCourseAccessService.NotFound(localizer);
        if (!await CourseManagementAccess.CanManage(users, instructorBatchScope, user.UserId, mapping, ct))
            return Error.Forbidden(ErrorCodes.LearnerCourse.AnnouncementForbidden, localizer[ErrorCodes.LearnerCourse.AnnouncementForbidden]);
        CourseAnnouncement? post;
        var isNew = !request.Id.HasValue;
        if (request.Id.HasValue)
        {
            post = await announcements.GetTrackedByIdForProgrammeCourseAsync(request.Id.Value, mapping.Id, ct);
            if (post == null) return LearnerCourseAccessService.NotFound();
        }
        else
        {
            post = new CourseAnnouncement { Id = Guid.CreateVersion7(), ProgrammeCourseId = mapping.Id, AuthorUserId = user.UserId, CreatedBy = user.UserId };
        }
        // Plain text content; clients must render as text, never raw HTML.
        post.Title = request.Title.Trim(); post.Body = request.Body.Trim(); post.IsPinned = request.IsPinned;
        post.IsPublished = request.IsPublished;
        if (post.IsPublished) post.PublishedAt ??= DateTime.UtcNow;
        post.UpdatedAt = DateTime.UtcNow; post.UpdatedBy = user.UserId;
        if (isNew) await announcements.AddAsync(post, ct);
        else await announcements.SaveChangesAsync(ct);
        return post.Id;
    }
}

public sealed class DeleteCourseAnnouncementHandler(
    ICourseAnnouncementRepository announcements,
    IProgrammeCourseRepository programmeCourses,
    IUserRepository users,
    IInstructorBatchScope instructorBatchScope,
    UserContext user,
    IStringLocalizer localizer) : IRequestHandler<DeleteCourseAnnouncement, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(DeleteCourseAnnouncement request, CancellationToken ct)
    {
        var post = await announcements.Get()
            .AsTracking()
            .FirstOrDefaultAsync(a => a.Id == request.AnnouncementId && !a.IsDeleted && a.IsActive, ct);
        if (post == null) return LearnerCourseAccessService.NotFound(localizer);

        var mapping = await programmeCourses.Get()
            .Include(x => x.Cohort)
            .Include(x => x.Programme)
            .FirstOrDefaultAsync(x => x.Id == post.ProgrammeCourseId && x.IsActive, ct);
        if (mapping?.Cohort == null || mapping.Programme == null)
            return LearnerCourseAccessService.NotFound(localizer);
        if (!await CourseManagementAccess.CanManage(users, instructorBatchScope, user.UserId, mapping, ct))
            return Error.Forbidden(ErrorCodes.LearnerCourse.AnnouncementForbidden, localizer[ErrorCodes.LearnerCourse.AnnouncementForbidden]);

        post.IsActive = false;
        post.UpdatedAt = DateTime.UtcNow;
        post.UpdatedBy = user.UserId;
        await announcements.SoftDeleteAsync(post, ct);
        return Result.Success;
    }
}

internal static class CourseManagementAccess
{
    public static async Task<bool> CanManage(
        IUserRepository users,
        IInstructorBatchScope instructorBatchScope,
        Guid userId,
        ProgrammeCourse mapping,
        CancellationToken ct)
    {
        var account = await users.Get().Include(x => x.UserRoles).FirstOrDefaultAsync(x => x.Id == userId && x.IsActive, ct);
        var roles = account?.UserRoles.Where(x => x.IsActive).Select(x => x.RoleId).ToList() ?? [];
        if (roles.Contains(SystemRoles.Administrator)) return true;
        if (mapping.Programme == null || mapping.Cohort == null || !mapping.Cohort.IsActive ||
            mapping.ProgrammeId != mapping.Cohort.ProgrammeId || mapping.Programme.UniversityId != mapping.Cohort.UniversityId) return false;
        if (account!.UniversityId != mapping.Programme.UniversityId) return false;
        if (roles.Contains(SystemRoles.InstituteAdmin)) return true;
        if (!roles.Contains(SystemRoles.Instructor)) return false;
        var batchScope = await instructorBatchScope.ResolveAsync(mapping.Programme.UniversityId, ct);
        return batchScope.HasCohort(mapping.Cohort.Id);
    }
}
public sealed class SetCoursePublicationHandler(
    ICourseDetailRepository courses,
    ICourseCurriculumModuleRepository modules,
    IProgrammeCourseRepository programmeCourses,
    IUserRepository users,
    IInstructorBatchScope instructorBatchScope,
    UserContext user,
    IStringLocalizer localizer) : IRequestHandler<SetCoursePublication, ErrorOr<bool>>
{
    public async Task<ErrorOr<bool>> Handle(SetCoursePublication request, CancellationToken ct)
    {
        var course = await courses.GetByIdAsync(request.CourseId, ct);
        if (course == null || !course.IsActive) return LearnerCourseAccessService.NotFound(localizer);
        var mappings = await programmeCourses.Get().Include(x => x.Cohort).Include(x => x.Programme)
            .Where(x => x.CourseId == course.Id && x.IsActive).ToListAsync(ct);
        var admin = await users.Get().AnyAsync(x => x.Id == user.UserId && x.IsActive && x.UserRoles.Any(r => r.RoleId == SystemRoles.Administrator && r.IsActive), ct);
        var isAssignedSkillOsMentor = mappings.Count == 0 && await courses.Get().AnyAsync(
            c => c.Id == course.Id && !c.IsDeleted && c.Instructor != null && c.Instructor.IsActive && c.Instructor.UserId == user.UserId,
            ct);
        if (mappings.Count == 0 && !admin && !isAssignedSkillOsMentor) return Error.Forbidden(ErrorCodes.LearnerCourse.PublishForbidden, localizer[ErrorCodes.LearnerCourse.PublishForbidden]);
        foreach (var mapping in mappings)
        {
            if (!await CourseManagementAccess.CanManage(users, instructorBatchScope, user.UserId, mapping, ct))
                return Error.Forbidden(ErrorCodes.LearnerCourse.PublishForbidden, localizer[ErrorCodes.LearnerCourse.PublishForbidden]);
            if (request.IsPublished && (mapping.Cohort == null || !mapping.Cohort.IsActive || mapping.Cohort.ProgrammeId != mapping.ProgrammeId))
                return Error.Validation(ErrorCodes.LearnerCourse.BatchRequired, localizer[ErrorCodes.LearnerCourse.BatchRequired]);
        }
        if (request.IsPublished)
        {
            var activeModules = await modules.Get()
                .AsNoTracking()
                .Include(m => m.Lectures.Where(l => !l.IsDeleted && l.IsActive))
                .Include(m => m.Labs.Where(l => !l.IsDeleted && l.IsActive))
                .Include(m => m.Assignments.Where(a => !a.IsDeleted && a.IsActive))
                .Where(m => m.CourseId == course.Id && !m.IsDeleted && m.IsActive)
                .ToListAsync(ct);

            if (activeModules.Count == 0)
            {
                return Error.Validation("Course.NoModules", "Add at least one curriculum module before publishing this course.");
            }

            var totalContentItems = activeModules.Sum(m => m.Lectures.Count + m.Labs.Count + m.Assignments.Count);
            if (totalContentItems == 0)
            {
                return Error.Validation("Course.EmptyCurriculum", "Add at least one lecture, lab, or assignment before publishing this course.");
            }

            var invalidLecture = activeModules
                .SelectMany(m => m.Lectures)
                .FirstOrDefault(l => !string.IsNullOrWhiteSpace(l.VideoBlob) && !CourseVideoUrlValidator.IsValidVideoSource(l.VideoBlob));
            if (invalidLecture != null)
            {
                return Error.Validation(
                    "Course.InvalidLectureVideo",
                    $"Lecture \"{invalidLecture.Title}\" has an invalid video URL. Fix or remove it before publishing.");
            }
        }
        course.IsPublished = request.IsPublished; course.UpdatedAt = DateTime.UtcNow; course.UpdatedBy = user.UserId;
        await courses.UpdateAsync(course, ct);
        return course.IsPublished;
    }
}
public sealed class GetManagedCourseAnnouncementsHandler(
    IProgrammeCourseRepository programmeCourses,
    ICourseAnnouncementRepository announcements,
    IUserRepository users,
    IInstructorBatchScope instructorBatchScope,
    UserContext user,
    IStringLocalizer localizer)
    : IRequestHandler<GetManagedCourseAnnouncements, ErrorOr<List<ManagedAnnouncementDto>>>
{
    public async Task<ErrorOr<List<ManagedAnnouncementDto>>> Handle(GetManagedCourseAnnouncements request, CancellationToken ct)
    {
        var mapping = await programmeCourses.Get().Include(x => x.Cohort).Include(x => x.Programme)
            .FirstOrDefaultAsync(x => x.Id == request.ProgrammeCourseId && x.IsActive, ct);
        if (mapping == null || !await CourseManagementAccess.CanManage(users, instructorBatchScope, user.UserId, mapping, ct))
            return Error.Forbidden(ErrorCodes.LearnerCourse.AnnouncementForbidden, localizer[ErrorCodes.LearnerCourse.AnnouncementForbidden]);
        return await announcements.Get().Where(x => x.ProgrammeCourseId == mapping.Id && x.IsActive)
            .OrderByDescending(x => x.CreatedAt).Select(x => new ManagedAnnouncementDto(x.Id, x.Title, x.Body, x.IsPinned, x.IsPublished)).ToListAsync(ct);
    }
}

public sealed class EnrollLearnerCourseHandler(
    IUserRepository users,
    ILearnerRepository learners,
    ICourseDetailRepository courses,
    ILearnerCourseEnrollmentRepository enrollments,
    UserContext user,
    IStringLocalizer localizer)
    : IRequestHandler<EnrollLearnerCourse, ErrorOr<EnrollCourseResultDto>>
{
    public async Task<ErrorOr<EnrollCourseResultDto>> Handle(EnrollLearnerCourse request, CancellationToken ct)
    {
        if (user.UserId == Guid.Empty)
            return Error.Unauthorized(ErrorCodes.LearnerCourse.Unauthorized, localizer[ErrorCodes.LearnerCourse.Unauthorized]);

        var dbUser = await users.Get()
            .Include(x => x.UserRoles)
            .FirstOrDefaultAsync(x => x.Id == user.UserId && x.IsActive &&
                x.UserRoles.Any(r => r.RoleId == SystemRoles.Learner && r.IsActive), ct);
        if (dbUser is null)
            return Error.Forbidden(ErrorCodes.LearnerCourse.LearnerRequired, localizer[ErrorCodes.LearnerCourse.LearnerRequired]);

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        var course = await courses.Get()
            .Include(x => x.ProgrammeCourses.Where(pc => !pc.IsDeleted && pc.IsActive))
            .FirstOrDefaultAsync(x => x.Slug == normalizedSlug && x.IsActive && x.IsPublished, ct);
        if (course is null)
            return Error.NotFound(ErrorCodes.Course.NotFound, localizer[ErrorCodes.Course.NotFound, request.Slug]);

        if (course.ProgrammeCourses.Count > 0)
            return Error.Forbidden(ErrorCodes.Course.UniversityOnly, localizer[ErrorCodes.Course.UniversityOnly]);

        var now = DateTime.UtcNow;
        var learner = await learners.Get().FirstOrDefaultAsync(x => x.UserId == dbUser.Id && x.IsActive, ct);
        if (learner is null)
        {
            learner = new SkillOS.Domain.User.Learner
            {
                Id = Guid.CreateVersion7(),
                UserId = dbUser.Id,
                FullName = dbUser.UserName ?? dbUser.Email ?? "Learner",
                CreatedAt = now,
                CreatedBy = dbUser.Id,
            };
            await learners.AddAsync(learner, ct);
            await learners.SaveChangesAsync(ct);
        }

        await using var tx = await enrollments.BeginTransactionAsync(ct);
        await enrollments.AcquireEnrollmentLockAsync(learner.Id, course.Id, ct);

        var existing = await enrollments.Get()
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(x => x.LearnerId == learner.Id && x.CourseId == course.Id, ct);

        if (existing is not null && existing.IsActive && !existing.IsDeleted)
        {
            await tx.CommitAsync(ct);
            return new EnrollCourseResultDto(true, existing.EnrolledAt);
        }

        if (existing is null)
        {
            existing = new LearnerCourseEnrollment
            {
                Id = Guid.CreateVersion7(),
                LearnerId = learner.Id,
                CourseId = course.Id,
                EnrolledAt = now,
                IsActive = true,
                CreatedAt = now,
                CreatedBy = dbUser.Id,
            };
            await enrollments.AddAsync(existing, ct);
        }
        else
        {
            existing.IsDeleted = false;
            existing.IsActive = true;
            existing.EnrolledAt = now;
            existing.UpdatedAt = now;
            existing.UpdatedBy = dbUser.Id;
        }

        await enrollments.SaveChangesAsync(ct);
        await courses.IncrementTotalLearnersAsync(course.Id, ct);
        await tx.CommitAsync(ct);

        return new EnrollCourseResultDto(true, existing.EnrolledAt);
    }
}
