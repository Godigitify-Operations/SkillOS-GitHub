using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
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

    public static ErrorOr<MediaLinkDto> Link(IBlobStorageService storage, AppConfiguration config, string? raw, bool external = false)
    {
        if (string.IsNullOrWhiteSpace(raw)) return Error.NotFound("Courses.MediaMissing", "This material has not been uploaded yet.");
        if (external)
        {
            if (!Uri.TryCreate(raw, UriKind.Absolute, out var uri) || (uri.Scheme != "https" && uri.Scheme != "http"))
                return Error.Validation("Courses.InvalidLink", "This resource has an invalid link.");
            return new MediaLinkDto(uri.ToString());
        }
        if (!storage.IsConfigured) return Error.Failure("Courses.StorageUnavailable", "Course media storage is unavailable.");
        var location = CourseBlobUrlHelper.TryExtractBlobLocation(storage, config.Storage.PublicContainer, config.Storage.PrivateContainer, raw);
        // Fail closed for public or external video/file URLs. Admin must move these to private storage.
        if (location == null || location.Value.Container == config.Storage.PublicContainer)
            return Error.Validation("Courses.PrivateMediaRequired", "Your instructor needs to upload this material to private course storage.");
        return new MediaLinkDto(storage.GenerateReadSasUrl(location.Value.Container, location.Value.BlobKey).Url.ToString());
    }
}
public sealed class GetLecturePlaybackHandler(
    ICourseCurriculumLectureRepository lectures,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config) : IRequestHandler<GetLecturePlayback, ErrorOr<MediaLinkDto>>
{
    public async Task<ErrorOr<MediaLinkDto>> Handle(GetLecturePlayback request, CancellationToken ct)
    {
        var context = await access.ResolveAsync(ct);
        if (context.IsError) return context.Errors;
        var allowed = access.Courses(context.Value).Select(x => x.CourseId);
        var lecture = await lectures.Get().FirstOrDefaultAsync(x =>
            x.Id == request.LectureId && x.IsActive && x.Module != null && x.Module.IsActive && allowed.Contains(x.Module.CourseId), ct);
        if (lecture == null) return LearnerCourseAccessService.NotFound();
        var isExternal = !string.IsNullOrWhiteSpace(lecture.VideoBlob) && LearnerMedia.IsExternalUrl(storage, config, lecture.VideoBlob);
        return LearnerMedia.Link(storage, config, lecture.VideoBlob, external: isExternal);
    }
}
public sealed class GetResourceDownloadHandler(
    ICourseResourceRepository resources,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config) : IRequestHandler<GetResourceDownload, ErrorOr<MediaLinkDto>>
{
    public async Task<ErrorOr<MediaLinkDto>> Handle(GetResourceDownload request, CancellationToken ct)
    {
        var context = await access.ResolveAsync(ct);
        if (context.IsError) return context.Errors;
        var allowed = access.Courses(context.Value).Select(x => x.CourseId);
        var resource = await resources.Get().FirstOrDefaultAsync(x => x.Id == request.ResourceId && x.IsActive &&
            allowed.Contains(x.CourseId) && (!x.ModuleId.HasValue || (x.Module != null && x.Module.IsActive && x.Module.CourseId == x.CourseId)) &&
            (!x.LectureId.HasValue || (x.Lecture != null && x.Lecture.IsActive && x.Lecture.Module != null && x.Lecture.Module.IsActive &&
                x.Lecture.Module.CourseId == x.CourseId && x.Lecture.ModuleId == x.ModuleId)), ct);
        if (resource == null) return LearnerCourseAccessService.NotFound();
        return LearnerMedia.Link(storage, config, resource.ResourceUrl, resource.ResourceType == AttachmentType.ExternalUrl);
    }
}
public sealed class SaveLectureProgressHandler(
    ICourseCurriculumLectureRepository lectures,
    ILearnerLectureProgressRepository lectureProgress,
    LearnerCourseAccessService access,
    UserContext user)
    : IRequestHandler<SaveLectureProgress, ErrorOr<ProgressDto>>
{
    public async Task<ErrorOr<ProgressDto>> Handle(SaveLectureProgress request, CancellationToken ct)
    {
        if (request.PositionSeconds < 0 || request.PositionSeconds > 604800)
            return Error.Validation("Courses.InvalidPosition", "Playback position is invalid.");
        var context = await access.ResolveAsync(ct);
        if (context.IsError) return context.Errors;
        var lecture = await lectures.Get().Include(x => x.Module)
            .FirstOrDefaultAsync(x => x.Id == request.LectureId && x.IsActive && x.Module != null && x.Module.IsActive, ct);
        if (lecture == null) return LearnerCourseAccessService.NotFound();
        var mapping = await access.Courses(context.Value).FirstOrDefaultAsync(x => x.CourseId == lecture.Module!.CourseId, ct);
        if (mapping == null) return LearnerCourseAccessService.NotFound();
        if (lecture.DurationSeconds.HasValue && (request.PositionSeconds > lecture.DurationSeconds.Value + 2 ||
            (request.Completed && request.PositionSeconds < lecture.DurationSeconds.Value - 2)))
            return Error.Validation("Courses.InvalidPosition", "Playback position does not match the lecture duration.");
        var clampedPosition = lecture.DurationSeconds.HasValue ? Math.Min(request.PositionSeconds, lecture.DurationSeconds.Value) : request.PositionSeconds;
        var progress = await lectureProgress.UpsertProgressAsync(
            context.Value.LearnerId, mapping.Id, lecture.Id, user.UserId,
            clampedPosition, request.Completed, DateTime.UtcNow, ct);
        return new ProgressDto(progress.Status == LectureProgressStatus.Completed ? "watched" : "in-progress", progress.LastPositionSeconds);
    }
}
public sealed class SaveCourseAnnouncementHandler(
    IProgrammeCourseRepository programmeCourses,
    ICourseAnnouncementRepository announcements,
    IUserRepository users,
    ICohortMentorRepository cohortMentors,
    UserContext user)
    : IRequestHandler<SaveCourseAnnouncement, ErrorOr<Guid>>
{
    public async Task<ErrorOr<Guid>> Handle(SaveCourseAnnouncement request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Length > 200 || string.IsNullOrWhiteSpace(request.Body) || request.Body.Length > 20000)
            return Error.Validation("Courses.InvalidAnnouncement", "Provide a title up to 200 characters and a message up to 20,000 characters.");
        var mapping = await programmeCourses.Get().Include(x => x.Cohort).Include(x => x.Programme)
            .FirstOrDefaultAsync(x => x.Id == request.ProgrammeCourseId && x.IsActive && x.CohortId != null && x.CourseId != null, ct);
        if (mapping?.Cohort == null || mapping.Programme == null || mapping.Cohort.ProgrammeId != mapping.ProgrammeId || mapping.Cohort.UniversityId != mapping.Programme.UniversityId)
            return LearnerCourseAccessService.NotFound();
        if (!await CourseManagementAccess.CanManage(users, cohortMentors, user.UserId, mapping, ct))
            return Error.Forbidden("Courses.AnnouncementForbidden", "You cannot manage announcements for this batch.");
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

internal static class CourseManagementAccess
{
    public static async Task<bool> CanManage(
        IUserRepository users,
        ICohortMentorRepository cohortMentors,
        Guid userId,
        ProgrammeCourse mapping,
        CancellationToken ct)
    {
        var account = await users.Get().Include(x => x.UserRoles).FirstOrDefaultAsync(x => x.Id == userId && x.IsActive, ct);
        var roles = account?.UserRoles.Where(x => x.IsActive).Select(x => x.RoleId).ToList() ?? [];
        if (roles.Contains(SystemRoles.Administrator)) return true;
        if (mapping.Programme == null || mapping.Cohort == null || !mapping.Cohort.IsActive ||
            mapping.ProgrammeId != mapping.Cohort.ProgrammeId || mapping.Programme.UniversityId != mapping.Cohort.UniversityId) return false;
        if (roles.Contains(SystemRoles.InstituteAdmin) && account!.UniversityId == mapping.Programme.UniversityId) return true;
        return roles.Contains(SystemRoles.Instructor) && await cohortMentors.Get().AnyAsync(x => x.IsActive && x.CohortId == mapping.CohortId &&
            (!x.Semester.HasValue || x.Semester == mapping.Semester) && x.Instructor != null && x.Instructor.IsActive && x.Instructor.UserId == userId, ct);
    }
}
public sealed class SetCoursePublicationHandler(
    ICourseDetailRepository courses,
    IProgrammeCourseRepository programmeCourses,
    IUserRepository users,
    ICohortMentorRepository cohortMentors,
    UserContext user) : IRequestHandler<SetCoursePublication, ErrorOr<bool>>
{
    public async Task<ErrorOr<bool>> Handle(SetCoursePublication request, CancellationToken ct)
    {
        var course = await courses.GetByIdAsync(request.CourseId, ct);
        if (course == null || !course.IsActive) return LearnerCourseAccessService.NotFound();
        var mappings = await programmeCourses.Get().Include(x => x.Cohort).Include(x => x.Programme)
            .Where(x => x.CourseId == course.Id && x.IsActive).ToListAsync(ct);
        var admin = await users.Get().AnyAsync(x => x.Id == user.UserId && x.IsActive && x.UserRoles.Any(r => r.RoleId == SystemRoles.Administrator && r.IsActive), ct);
        if (mappings.Count == 0 && !admin) return Error.Forbidden("Courses.PublishForbidden", "You cannot publish this course.");
        foreach (var mapping in mappings)
        {
            if (!await CourseManagementAccess.CanManage(users, cohortMentors, user.UserId, mapping, ct))
                return Error.Forbidden("Courses.PublishForbidden", "You cannot publish this course for all its assigned batches.");
            if (request.IsPublished && (mapping.Cohort == null || !mapping.Cohort.IsActive || mapping.Cohort.ProgrammeId != mapping.ProgrammeId ||
                (!mapping.Cohort.Semesters.Contains(mapping.Semester) && mapping.Cohort.CurrentSemester != mapping.Semester)))
                return Error.Validation("Courses.BatchRequired", "Assign a valid batch and configured semester before publishing.");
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
    ICohortMentorRepository cohortMentors,
    UserContext user)
    : IRequestHandler<GetManagedCourseAnnouncements, ErrorOr<List<ManagedAnnouncementDto>>>
{
    public async Task<ErrorOr<List<ManagedAnnouncementDto>>> Handle(GetManagedCourseAnnouncements request, CancellationToken ct)
    {
        var mapping = await programmeCourses.Get().Include(x => x.Cohort).Include(x => x.Programme)
            .FirstOrDefaultAsync(x => x.Id == request.ProgrammeCourseId && x.IsActive, ct);
        if (mapping == null || !await CourseManagementAccess.CanManage(users, cohortMentors, user.UserId, mapping, ct))
            return Error.Forbidden("Courses.AnnouncementForbidden", "You cannot manage announcements for this batch.");
        return await announcements.Get().Where(x => x.ProgrammeCourseId == mapping.Id && x.IsActive)
            .OrderByDescending(x => x.CreatedAt).Select(x => new ManagedAnnouncementDto(x.Id, x.Title, x.Body, x.IsPinned, x.IsPublished)).ToListAsync(ct);
    }
}
