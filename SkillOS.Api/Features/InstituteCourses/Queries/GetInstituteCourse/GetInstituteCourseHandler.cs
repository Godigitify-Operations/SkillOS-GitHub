using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Api.Shared;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteCourse;

public class GetInstituteCourseHandler : IRequestHandler<GetInstituteCourseQuery, ErrorOr<InstituteCourseDetailDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly ILearnerSubmissionRepository _submissions;
    private readonly ICohortMemberRepository _cohortMembers;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _publicContainer;
    private readonly string _privateContainer;
    private readonly IStringLocalizer _localizer;

    public GetInstituteCourseHandler(
        ICourseDetailRepository courses,
        ILearnerSubmissionRepository submissions,
        ICohortMemberRepository cohortMembers,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _submissions = submissions;
        _cohortMembers = cohortMembers;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _blobStorage = blobStorage;
        _publicContainer = configuration.Storage.PublicContainer;
        _privateContainer = configuration.Storage.PrivateContainer;
        _localizer = localizer;
    }

    public async Task<ErrorOr<InstituteCourseDetailDto>> Handle(
        GetInstituteCourseQuery request,
        CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _courses.Get()
            .AsNoTracking()
            .AsSplitQuery()
            .Include(c => c.Instructor)
            .Include(c => c.ProgrammeCourses.Where(pc => !pc.IsDeleted && pc.IsActive))
                .ThenInclude(pc => pc.Programme)
                    .ThenInclude(p => p!.FieldOfStudy)
            .Include(c => c.ProgrammeCourses.Where(pc => !pc.IsDeleted && pc.IsActive))
                .ThenInclude(pc => pc.Cohort)
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Lectures.Where(l => !l.IsDeleted && l.IsActive))
                    .ThenInclude(l => l.Resources.Where(r => !r.IsDeleted && r.IsActive))
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Labs.Where(lab => !lab.IsDeleted))
                    .ThenInclude(lab => lab.StarterFiles.Where(sf => !sf.IsDeleted))
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Labs.Where(lab => !lab.IsDeleted))
                    .ThenInclude(lab => lab.Attachments.Where(att => !att.IsDeleted))
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Labs.Where(lab => !lab.IsDeleted))
                    .ThenInclude(lab => lab.TestCases.Where(tc => !tc.IsDeleted))
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Assignments.Where(a => !a.IsDeleted && a.IsActive))
            .FirstOrDefaultAsync(c => !c.IsDeleted && c.Slug.ToLower() == normalizedSlug, cancellationToken);

        if (course is null)
        {
            return Error.NotFound(
                ErrorCodes.Course.NotFound,
                _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);
        }

        var isSkillOsMentor = await _userRoles.ExistsAsync(
            ur => ur.UserId == _userContext.UserId && ur.RoleId == SystemRoles.SkillOSMentor && !ur.IsDeleted && ur.IsActive,
            cancellationToken);
        var isHigherRole = await _userRoles.ExistsAsync(
            ur => ur.UserId == _userContext.UserId
                  && (ur.RoleId == SystemRoles.Administrator || ur.RoleId == SystemRoles.InstituteAdmin || ur.RoleId == SystemRoles.Instructor)
                  && !ur.IsDeleted
                  && ur.IsActive,
            cancellationToken);

        if (isSkillOsMentor && !isHigherRole && course.Instructor?.UserId != _userContext.UserId)
        {
            return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
        }

        var batchScope = await _instructorBatchScope.ResolveAsync(_userContext.UniversityId, cancellationToken);
        if (batchScope.IsBatchScoped)
        {
            var hasBatchCourseAccess = course.ProgrammeCourses.Any(pc =>
                !pc.IsDeleted &&
                (!_userContext.UniversityId.HasValue || pc.Programme?.UniversityId == _userContext.UniversityId.Value) &&
                ((pc.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(pc.CohortId.Value)) ||
                 (!pc.CohortId.HasValue && batchScope.AssignedProgrammeIds.Contains(pc.ProgrammeId))));

            if (!hasBatchCourseAccess)
            {
                return Error.Forbidden(ErrorCodes.User.Forbidden, _localizer[ErrorCodes.User.Forbidden]);
            }
        }

        var programmeMapping = course.ProgrammeCourses
            .Where(pc => !pc.IsDeleted)
            .OrderBy(pc => pc.Semester)
            .ThenBy(pc => pc.DisplayOrder)
            .FirstOrDefault();

        var totalLabs = 0;
        var totalAssignments = 0;
        var totalResources = 0;

        var modulesDto = new List<ModuleContentDto>();

        var activeModules = course.Modules
            .Where(m => !m.IsDeleted && m.IsActive)
            .ToList();

        var sortedModules = activeModules
            .OrderBy(m => m.OrderIndex)
            .ThenBy(m => m.CreatedAt)
            .ToList();

        var labIds = activeModules.SelectMany(m => m.Labs).Select(l => l.Id).ToList();
        var assignmentIds = activeModules.SelectMany(m => m.Assignments).Select(a => a.Id).ToList();
        var programmeCourseIds = course.ProgrammeCourses.Select(pc => pc.Id).ToList();

        var submissionsQuery = _submissions.Get()
            .AsNoTracking()
            .Where(s => !s.IsDeleted && s.IsActive &&
                ((s.ProgrammeCourseId.HasValue && programmeCourseIds.Contains(s.ProgrammeCourseId.Value)) ||
                 (s.CourseLabId.HasValue && labIds.Contains(s.CourseLabId.Value)) ||
                 (s.CourseAssignmentId.HasValue && assignmentIds.Contains(s.CourseAssignmentId.Value))));

        if (batchScope.IsBatchScoped)
        {
            submissionsQuery = submissionsQuery.Where(s =>
                batchScope.AssignedLearnerIds.Contains(s.LearnerId));
        }

        var submissions = await submissionsQuery
            .Select(s => new { s.Status, s.CourseLabId, s.CourseAssignmentId })
            .ToListAsync(cancellationToken);

        var totalSubmissions = submissions.Count;
        var gradedSubmissions = submissions.Count(s => s.Status == LearnerSubmissionStatus.Graded);
        var pendingReviewSubmissions = submissions.Count(s => s.Status == LearnerSubmissionStatus.Submitted);

        var labSubmissionCounts = submissions
            .Where(s => s.CourseLabId.HasValue)
            .GroupBy(s => s.CourseLabId!.Value)
            .ToDictionary(g => g.Key, g => g.Count());

        var assignmentSubmissionCounts = submissions
            .Where(s => s.CourseAssignmentId.HasValue)
            .GroupBy(s => s.CourseAssignmentId!.Value)
            .ToDictionary(g => g.Key, g => g.Count());

        var totalStudentsCount = 0;
        if (programmeMapping is not null)
        {
            var memberQuery = _cohortMembers.Get()
                .AsNoTracking()
                .Where(m => !m.IsDeleted && m.IsActive &&
                    m.Status == CohortMemberStatus.Active &&
                    m.LeftAt == null &&
                    m.Semester == programmeMapping.Semester);

            memberQuery = programmeMapping.CohortId.HasValue
                ? memberQuery.Where(m => m.CohortId == programmeMapping.CohortId.Value)
                : memberQuery.Where(m => m.Cohort != null && !m.Cohort.IsDeleted && m.Cohort.IsActive && m.Cohort.ProgrammeId == programmeMapping.ProgrammeId);

            if (batchScope.IsBatchScoped)
            {
                memberQuery = memberQuery.Where(m => batchScope.AssignedCohortIds.Contains(m.CohortId));
            }

            totalStudentsCount = await memberQuery.Select(m => m.LearnerId).Distinct().CountAsync(cancellationToken);
        }

        foreach (var mod in sortedModules)
        {
            var moduleDto = new ModuleContentDto
            {
                ModuleId = mod.Id,
                Title = mod.Title,
                OrderIndex = mod.OrderIndex,
            };

            var moduleTotalPoints = 0;

            // Lectures under module
            foreach (var lecture in mod.Lectures.OrderBy(l => l.OrderIndex))
            {
                var lectureNumber = string.IsNullOrWhiteSpace(lecture.LectureNumber)
                    ? $"{mod.OrderIndex}.{lecture.OrderIndex}"
                    : lecture.LectureNumber;

                var resolvedVideoBlob = CourseBlobUrlHelper.ResolveMediaUrl(_blobStorage, _publicContainer, _privateContainer, lecture.VideoBlob);

                var lectureDto = new ModuleLectureOptionDto
                {
                    LectureId = lecture.Id,
                    LessonId = lecture.Id,
                    Title = lecture.Title,
                    LectureNumber = lectureNumber,
                    LessonNumber = lectureNumber,
                    DurationFormatted = lecture.DurationFormatted,
                    VideoBlob = resolvedVideoBlob,
                    IsFreePreview = lecture.IsFreePreview,
                    OrderIndex = lecture.OrderIndex,
                    HasLab = false
                };

                moduleDto.Lectures.Add(lectureDto);
                moduleDto.Lessons.Add(new ModuleLessonOptionDto
                {
                    LectureId = lecture.Id,
                    LessonId = lecture.Id,
                    Title = lecture.Title,
                    LectureNumber = lectureNumber,
                    LessonNumber = lectureNumber,
                    DurationFormatted = lecture.DurationFormatted,
                    VideoBlob = resolvedVideoBlob,
                    IsFreePreview = lecture.IsFreePreview,
                    OrderIndex = lecture.OrderIndex,
                    HasLab = false
                });

                foreach (var res in lecture.Resources.OrderBy(r => r.OrderIndex))
                {
                    totalResources++;
                    moduleDto.Resources.Add(new ResourceItemDto
                    {
                        Id = res.Id,
                        LectureId = lecture.Id,
                        LectureTitle = lecture.Title,
                        ModuleId = mod.Id,
                        ModuleTitle = mod.Title,
                        Title = res.Title,
                        Type = res.ResourceType.ToString(),
                        Url = CourseBlobUrlHelper.ResolveMediaUrl(_blobStorage, _publicContainer, _privateContainer, res.ResourceUrl) ?? string.Empty,
                        DownloadUrl = CourseBlobUrlHelper.ResolveDownloadUrl(_blobStorage, _publicContainer, _privateContainer, res.ResourceUrl, res.ResourceType, res.Title),
                        FileSizeBytes = res.FileSizeBytes,
                        OrderIndex = res.OrderIndex
                    });
                }
            }

            // Labs directly under module
            foreach (var lab in mod.Labs.OrderBy(l => l.OrderIndex))
            {
                totalLabs++;
                moduleTotalPoints += lab.TotalPoints;

                var attachmentsDto = lab.Attachments.OrderBy(a => a.OrderIndex).Adapt<List<LabAttachmentDto>>();
                foreach (var att in attachmentsDto)
                {
                    att.Url = CourseBlobUrlHelper.ResolveMediaUrl(_blobStorage, _publicContainer, _privateContainer, att.Url) ?? att.Url;
                }

                moduleDto.Labs.Add(new LessonLabItemDto
                {
                    ModuleId = mod.Id,
                    LessonId = lab.LectureId,
                    LabId = lab.Id,
                    LabNumber = !string.IsNullOrWhiteSpace(lab.LabCode) ? lab.LabCode : string.Empty,
                    Title = lab.Title,
                    ShortDescription = lab.ShortDescription,
                    Type = lab.Category.ToString(),
                    LabContent = lab.LabContent,
                    Category = lab.Category,
                    SubmissionType = lab.SubmissionType,
                    RuntimeLanguage = lab.RuntimeLanguage,
                    AllowedLanguages = lab.AllowedLanguages,
                    SetupSql = lab.SetupSql,
                    RunnerTemplateOverrides = lab.RunnerTemplateOverrides,
                    FunctionSignature = lab.FunctionSignature is null
                        ? null
                        : new SkillOS.Api.Features.InstituteContests.DTOs.ProblemFunctionSignatureDto(
                            lab.FunctionSignature.FunctionName,
                            lab.FunctionSignature.ReturnType,
                            lab.FunctionSignature.Parameters
                                .Select(param => new SkillOS.Api.Features.InstituteContests.DTOs.ProblemFunctionParameterDto(param.Name, param.Type))
                                .ToList()),
                    Visibility = lab.Visibility,
                    Points = lab.TotalPoints,
                    PassPoints = lab.PassPoints,
                    MaxAttempts = lab.MaxAttempts,
                    TimeLimitMinutes = lab.TimeLimitMinutes,
                    AvailableFrom = lab.AvailableFrom,
                    AvailableUntil = lab.AvailableUntil,
                    SubmittedCount = labSubmissionCounts.GetValueOrDefault(lab.Id),
                    TotalStudentsCount = totalStudentsCount,
                    StarterFiles = lab.StarterFiles.OrderBy(f => f.OrderIndex).Adapt<List<LabStarterFileDto>>(),
                    Attachments = attachmentsDto,
                    TestCases = lab.TestCases.OrderBy(t => t.OrderIndex).Adapt<List<LabTestCaseDto>>()
                });
            }

            // Assignments directly under module
            foreach (var assign in mod.Assignments.OrderBy(a => a.OrderIndex))
            {
                totalAssignments++;
                var assignedLecture = assign.LectureId.HasValue
                    ? mod.Lectures.FirstOrDefault(l => l.Id == assign.LectureId.Value)
                    : null;
                moduleDto.Assignments.Add(new AssignmentItemDto
                {
                    Id = assign.Id,
                    ModuleId = mod.Id,
                    LessonId = assign.LectureId,
                    LessonTitle = assignedLecture?.Title,
                    AssignmentCode = assign.AssignmentCode,
                    Title = assign.Title,
                    Description = assign.Description,
                    TotalPoints = assign.TotalPoints,
                    DueDate = assign.DueDate?.ToString("MMM dd, yyyy"),
                    DueDateIso = assign.DueDate,
                    Visibility = assign.Visibility,
                    OrderIndex = assign.OrderIndex,
                    SubmittedCount = assignmentSubmissionCounts.GetValueOrDefault(assign.Id),
                    TotalStudentsCount = totalStudentsCount,
                });
            }

            moduleDto.TotalLabs = mod.Labs.Count;
            moduleDto.TotalPoints = moduleTotalPoints;
            modulesDto.Add(moduleDto);
        }

        var totalModules = modulesDto.Count;
        var readyModulesCount = modulesDto.Count(m => m.Lectures.Count > 0 || m.Labs.Count > 0);
        var readinessPercentage = totalModules > 0 ? (int)Math.Round((double)readyModulesCount / totalModules * 100) : 0;

        string? thumbnailUrl = null;
        if (_blobStorage.IsConfigured && !string.IsNullOrWhiteSpace(course.ThumbnailBlob))
        {
            var trimmedThumb = course.ThumbnailBlob.Trim();
            if (programmeMapping is null)
            {
                thumbnailUrl = SkillOS.Api.Features.Courses.Shared.CourseMediaHelper.ResolveBlobUrl(
                    _blobStorage, _publicContainer, trimmedThumb);
            }
            else if (trimmedThumb.Contains("://", StringComparison.Ordinal) || trimmedThumb.StartsWith('/'))
            {
                thumbnailUrl = CourseBlobUrlHelper.ResolveMediaUrl(
                    _blobStorage, _publicContainer, _privateContainer, trimmedThumb);
            }
            else
            {
                var inPrivate = await _blobStorage.GetPropertiesAsync(
                    _privateContainer, trimmedThumb, cancellationToken) is not null;
                thumbnailUrl = inPrivate
                    ? CourseBlobUrlHelper.ResolveMediaUrl(
                        _blobStorage, _publicContainer, _privateContainer, trimmedThumb)
                    : SkillOS.Api.Features.Courses.Shared.CourseMediaHelper.ResolveBlobUrl(
                        _blobStorage, _publicContainer, trimmedThumb);
            }
        }

        return new InstituteCourseDetailDto
        {
            CourseId = course.Id,
            ProgrammeCourseId = programmeMapping?.Id,
            IsPublished = course.IsPublished,
            Title = course.Title,
            Slug = course.Slug,
            CourseCode = programmeMapping?.CourseCode ?? course.CourseCode ?? "SKILLOS",
            DepartmentId = programmeMapping?.ProgrammeId ?? 0,
            DepartmentName = programmeMapping?.Programme?.Name ?? programmeMapping?.Programme?.FieldOfStudy?.Name ?? string.Empty,
            CohortId = programmeMapping?.CohortId,
            CohortName = programmeMapping?.Cohort?.Name,
            Semester = programmeMapping?.Semester ?? 0,
            Credits = programmeMapping?.Credits ?? 0m,
            Subtitle = course.Subtitle,
            Category = course.Category.HasValue ? (int)course.Category.Value : null,
            DifficultyLevel = (int)course.DifficultyLevel,
            DurationWeeks = course.DurationWeeks,
            TotalHours = course.TotalHours,
            ThumbnailBlob = course.ThumbnailBlob,
            ThumbnailUrl = thumbnailUrl,
            IsActive = course.IsActive,
            TotalModules = totalModules,
            TotalLabs = totalLabs,
            TotalAssignments = totalAssignments,
            TotalResources = totalResources,
            CourseProgressPercentage = readinessPercentage,
            CompletedModulesCount = readyModulesCount,
            TotalSubmissions = totalSubmissions,
            GradedSubmissions = gradedSubmissions,
            PendingReviewSubmissions = pendingReviewSubmissions,
            Modules = modulesDto
        };
    }
}

