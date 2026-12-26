using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.LearnerSubmissions;
namespace SkillOS.Api.Features.LearnerCourses;

public sealed record GetAcademicContext : IRequest<ErrorOr<AcademicContext>>;
public sealed class GetLearnerCourses : IRequest<ErrorOr<LearnerCoursesDto>>
{
    public int? Semester { get; set; }
    public int? ProgrammeId { get; set; }
    public Guid? UniversityId { get; set; }
    public string? Search { get; set; }
    public string? SortBy { get; set; }
    public string? SortDirection { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}
public sealed class LearnerCoursesDto : UniversityCoursesResponseDto
{
    public int AllowedSemester { get; set; }
    public Guid CohortId { get; set; }
    public string BatchName { get; set; } = "";
    public List<int> ConfiguredSemesters { get; set; } = [];
}
public sealed class GetLearnerCourse : IRequest<ErrorOr<LearnerCourseDto>> { public string Slug { get; set; } = ""; }
public sealed record LearnerCourseDto(CourseDetailsDto Course, CourseLearningDto Learning, Guid ProgrammeCourseId);
public sealed class CourseLearningDto
{
    public Dictionary<Guid, string> LessonStates { get; set; } = [];
    public Dictionary<Guid, int> Positions { get; set; } = [];
    public object? Resume { get; set; }
    public List<SubmissionItemDto> Items { get; set; } = [];
    public List<LearningResourceDto> Resources { get; set; } = [];
    public List<AnnouncementDto> Announcements { get; set; } = [];
    public string? CoInstructor { get; set; }
    public string? OfficeHours { get; set; }
}
public sealed record LearningResourceDto(Guid Id, int? ModuleNumber, string Kind, string Title, string Meta);
public sealed record AnnouncementDto(Guid Id, string Author, DateTime? PostedAt, bool Pinned, string Title, string Body);
public sealed class GetLecturePlayback : IRequest<ErrorOr<MediaLinkDto>> { public Guid LectureId { get; set; } }
public sealed class GetResourceDownload : IRequest<ErrorOr<MediaLinkDto>> { public Guid ResourceId { get; set; } }
public sealed record MediaLinkDto(string Url);
public sealed class SaveLectureProgress : IRequest<ErrorOr<ProgressDto>>
{
    public Guid LectureId { get; set; }
    public int PositionSeconds { get; set; }
    public bool Completed { get; set; }
}
public sealed record ProgressDto(string Status, int PositionSeconds);
public sealed class GetCourseAnnouncements : IRequest<ErrorOr<List<AnnouncementDto>>> { public string Slug { get; set; } = ""; }
public sealed class SaveCourseAnnouncement : IRequest<ErrorOr<Guid>>
{
    public Guid ProgrammeCourseId { get; set; }
    public Guid? Id { get; set; }
    public string Title { get; set; } = "";
    public string Body { get; set; } = "";
    public bool IsPinned { get; set; }
    public bool IsPublished { get; set; }
}

public sealed class SetCoursePublication : IRequest<ErrorOr<bool>>
{
    public Guid CourseId { get; set; }
    public bool IsPublished { get; set; }
}
public sealed class GetManagedCourseAnnouncements : IRequest<ErrorOr<List<ManagedAnnouncementDto>>>
{
    public Guid ProgrammeCourseId { get; set; }
}
public sealed record ManagedAnnouncementDto(Guid Id, string Title, string Body, bool IsPinned, bool IsPublished);
public sealed record DeleteCourseAnnouncement(Guid AnnouncementId) : IRequest<ErrorOr<Success>>;

public sealed class EnrollLearnerCourse : IRequest<ErrorOr<EnrollCourseResultDto>>
{
    public string Slug { get; set; } = "";
}
public sealed record EnrollCourseResultDto(bool Enrolled, DateTime EnrolledAt);
public sealed record GetEnrolledCourses : IRequest<ErrorOr<List<CourseSummaryDto>>>;
public sealed record GetLearningProgressSummary : IRequest<ErrorOr<LearningProgressSummaryDto>>;
public sealed record MonthlyLearningHoursDto(string Label, double Hours);
public static class SemesterCourseStatus
{
    public const string Completed = "Completed";
    public const string InProgress = "In Progress";
    public const string Pending = "Pending";
}

public static class UpcomingDeadlineKind
{
    public const string Assignment = "Assignment";
}

public sealed record SemesterCourseProgressDto(
    Guid ProgrammeCourseId,
    string Slug,
    string Title,
    string CourseCode,
    string Status);
public sealed record UpcomingDeadlineDto(
    Guid Id,
    string Title,
    string Kind,
    DateTime DueAtUtc,
    string CourseSlug);
public sealed record LearningProgressSummaryDto(
    int CoursesInProgress,
    int TotalSemesterCourses,
    int ProgressPercent,
    int CertificatesEarned,
    double LearningHoursThisSemester,
    List<MonthlyLearningHoursDto> MonthlyHours,
    int CompletedSemesterCourses,
    List<SemesterCourseProgressDto> SemesterCourses,
    List<UpcomingDeadlineDto> UpcomingDeadlines);
