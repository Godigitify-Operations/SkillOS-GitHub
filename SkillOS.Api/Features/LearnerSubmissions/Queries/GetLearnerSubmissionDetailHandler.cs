using ErrorOr;
using Ganss.Xss;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Features.LearnerCourses;
using SkillOS.Api.Features.LearnerSubmissions.Shared;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Submissions;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.LearnerSubmissions.Queries;

public sealed class GetLearnerSubmissionDetailHandler(
    ICourseLabRepository labsRepo,
    ICourseAssignmentRepository assignmentsRepo,
    ICourseCurriculumModuleRepository modulesRepo,
    ICourseResourceRepository resourcesRepo,
    ILearnerSubmissionRepository submissionsRepo,
    LearnerCourseAccessService access)
    : IRequestHandler<GetLearnerSubmissionDetail, ErrorOr<SubmissionDetailDto>>
{
    public async Task<ErrorOr<SubmissionDetailDto>> Handle(GetLearnerSubmissionDetail request, CancellationToken ct)
    {
        var allowedResult = await access.ResolveAllowedCoursesAsync(ct);
        if (allowedResult.IsError) return allowedResult.Errors;
        var courseIds = allowedResult.Value.CourseIds;

        if (courseIds.Count == 0)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Work item not found.");

        var lab = await labsRepo.Get()
            .Include(x => x.Module!).ThenInclude(m => m.Course!).ThenInclude(c => c.Instructor)
            .Include(x => x.StarterFiles.Where(f => f.IsActive).OrderBy(f => f.OrderIndex))
            .Include(x => x.Attachments.Where(a => a.IsActive).OrderBy(a => a.OrderIndex))
            .Include(x => x.TestCases.Where(t => t.IsActive).OrderBy(t => t.OrderIndex))
            .FirstOrDefaultAsync(x =>
                x.Id == request.WorkItemId &&
                x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                x.Module != null && x.Module.IsActive &&
                courseIds.Contains(x.Module.CourseId), ct);

        CourseAssignment? assignment = null;
        if (lab == null)
        {
            assignment = await assignmentsRepo.Get()
                .Include(x => x.Module!).ThenInclude(m => m.Course!).ThenInclude(c => c.Instructor)
                .FirstOrDefaultAsync(x =>
                    x.Id == request.WorkItemId &&
                    x.IsActive &&
                    x.Visibility == ContentVisibility.VisibleToStudents &&
                    x.Module != null && x.Module.IsActive &&
                    courseIds.Contains(x.Module.CourseId), ct);
        }

        if (lab == null && assignment == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Work item not found.");

        var targetCourseId = lab != null ? lab.Module!.CourseId : assignment!.Module!.CourseId;
        var course = lab != null ? lab.Module!.Course! : assignment!.Module!.Course!;
        var courseAccessResult = await access.ResolveCourseAccessByCourseIdAsync(targetCourseId, ct);
        if (courseAccessResult.IsError) return courseAccessResult.Errors;
        var courseAccess = courseAccessResult.Value;

        var courseModules = await modulesRepo.Get()
            .Where(x => x.CourseId == course.Id && x.IsActive)
            .OrderBy(x => x.OrderIndex).ThenBy(x => x.Id)
            .ToListAsync(ct);

        var submission = await submissionsRepo.Get()
            .Include(x => x.GradedByUser)
            .Include(x => x.Attempts.Where(a => a.IsActive).OrderBy(a => a.AttemptNumber))
            .FirstOrDefaultAsync(x =>
                x.LearnerId == courseAccess.LearnerId &&
                x.ProgrammeCourseId == courseAccess.ProgrammeCourseId &&
                x.IsActive &&
                (lab != null ? x.CourseLabId == lab.Id : x.CourseAssignmentId == assignment!.Id), ct);

        var sanitizer = new HtmlSanitizer();
        var now = DateTime.UtcNow;
        var latestAttempt = submission?.Attempts.OrderByDescending(a => a.AttemptNumber).FirstOrDefault();

        var courseDto = new SubmissionCourseDto
        {
            Id = course.Id.ToString(),
            Code = courseAccess.CourseCode ?? string.Empty,
            Name = course.Title,
            Color = SubmissionMapper.PickCourseColor(0),
            Instructor = course.Instructor?.Name ?? "Instructor",
        };

        if (lab != null)
        {
            var isLocked = lab.AvailableFrom.HasValue && now < lab.AvailableFrom.Value;
            var item = SubmissionMapper.MapLabItem(
                lab, course.Id, SubmissionMapper.FormatModuleLabel(courseModules, lab.ModuleId),
                submission, latestAttempt, lab.TestCases.Count, sanitizer, now);

            var categoryLabel = lab.Category == LabCategory.Project ? "Project lab" : lab.Category == LabCategory.Guided ? "Guided lab" : "Practice lab";

            if (isLocked)
            {
                return new SubmissionDetailDto
                {
                    Item = item,
                    Course = courseDto,
                    CategoryLabel = categoryLabel,
                    SubmissionType = lab.SubmissionType.ToString(),
                    Language = lab.RuntimeLanguage?.ToString(),
                    PassPoints = lab.PassPoints,
                    TimeLimitMinutes = lab.TimeLimitMinutes,
                    Progress = BuildProgressSteps(item, submission, isLocked: true),
                };
            }

            var visibleTestCases = lab.TestCases.Where(t => !t.IsHidden).ToList();

            var detail = new SubmissionDetailDto
            {
                Item = item,
                Course = courseDto,
                CategoryLabel = categoryLabel,
                SubmissionType = lab.SubmissionType.ToString(),
                Language = lab.RuntimeLanguage?.ToString(),
                AllowedLanguages = lab.AllowedLanguages.Count > 0
                    ? lab.AllowedLanguages
                    : lab.RuntimeLanguage.HasValue
                        ? [LabJudgeHelper.NormalizeLanguage(null, lab.RuntimeLanguage)]
                        : null,
                StarterTemplates = lab.Category == LabCategory.Practice
                    ? new Dictionary<string, string>(
                        ContestStarterTemplates.ResolveForProblem(
                            lab.AllowedLanguages,
                            lab.LabCode,
                            lab.Title,
                            "algorithms",
                            lab.FunctionSignature),
                        StringComparer.OrdinalIgnoreCase)
                    : null,
                PassPoints = lab.PassPoints,
                TimeLimitMinutes = lab.TimeLimitMinutes,
                Progress = BuildProgressSteps(item, submission),
                StarterFiles = lab.StarterFiles.Count > 0
                    ? lab.StarterFiles.Select(f => new LabStarterFileViewDto
                    {
                        Id = f.Id.ToString(),
                        FileName = f.FileName,
                        Content = f.Content,
                        IsReadOnly = f.IsReadOnly,
                    }).ToList()
                    : null,
                TestCases = visibleTestCases.Count > 0
                    ? visibleTestCases.Select(t => new LabVisibleTestCaseDto
                    {
                        Title = t.Title,
                        Input = t.Input,
                        ExpectedOutput = t.ExpectedOutput,
                        PointsWeight = t.PointsWeight,
                    }).ToList()
                    : null,
                Upload = lab.SubmissionType == LabSubmissionType.File
                    ? new SubmissionUploadRulesDto
                    {
                        FileTypes = "Documents, media, archives, or code files",
                        MaxFileMb = SubmissionMapper.DefaultMaxFileSizeMb,
                        AllowsLink = false,
                    }
                    : null,
                Brief = new SubmissionBriefDto
                {
                    Text = sanitizer.Sanitize(lab.LabContent),
                    Files = lab.Attachments.Select(a => new SubmissionBriefFileDto
                    {
                        Id = a.Id.ToString(),
                        Name = a.Title,
                        Size = a.FileSizeBytes.HasValue ? $"{Math.Max(1, a.FileSizeBytes.Value / 1024)} KB" : null,
                        IsExternal = a.Type == AttachmentType.ExternalUrl,
                    }).ToList(),
                },
            };

            if (latestAttempt != null)
            {
                var testRows = SubmissionMapper.DeserializeTestResults(latestAttempt.TestResultsJson);
                if (testRows.Count > 0)
                {
                    detail.Tests = new SubmissionTestsSectionDto
                    {
                        Summary = $"{latestAttempt.TestsPassed ?? 0} of {latestAttempt.TestsTotal ?? testRows.Count} passed",
                        Rows = testRows,
                    };
                }

                if (!string.IsNullOrWhiteSpace(latestAttempt.SourceCode))
                {
                    detail.Code = new SubmissionCodeDto
                    {
                        FileName = latestAttempt.FileName ?? $"solution.{GetExtension(lab.RuntimeLanguage)}",
                        Source = latestAttempt.SourceCode,
                        Language = latestAttempt.Language,
                    };
                }
            }

            if (submission != null && submission.Attempts.Count > 0)
            {
                detail.Attempts = new SubmissionAttemptsSectionDto
                {
                    Rows = submission.Attempts.Select(a => new SubmissionAttemptDto
                    {
                        Id = a.Id.ToString(),
                        Label = $"Attempt {a.AttemptNumber}",
                        Summary = a.TestsTotal.HasValue
                            ? $"{a.TestsPassed ?? 0}/{a.TestsTotal} tests · {a.SubmittedAt:MMM d, HH:mm} UTC"
                            : $"{a.FileName ?? a.ExternalUrl ?? "Submitted"} · {a.SubmittedAt:MMM d, HH:mm} UTC",
                        Counted = a.IsCountedForGrade,
                        HasDownload = !string.IsNullOrWhiteSpace(a.FileBlobKey) || !string.IsNullOrWhiteSpace(a.ExternalUrl),
                    }).ToList(),
                };
            }

            detail.Feedback = BuildFeedback(submission, courseDto.Instructor);

            return detail;
        }

        // Assignment detail
        var asg = assignment!;
        var asgItem = SubmissionMapper.MapAssignmentItem(
            asg, course.Id, SubmissionMapper.FormatModuleLabel(courseModules, asg.ModuleId),
            submission, sanitizer, now);

        var resources = await resourcesRepo.Get()
            .Where(x => x.CourseId == course.Id && x.IsActive &&
                (x.ModuleId == asg.ModuleId && (!x.LectureId.HasValue || x.LectureId == asg.LectureId)))
            .OrderBy(x => x.OrderIndex)
            .ToListAsync(ct);

        var asgDetail = new SubmissionDetailDto
        {
            Item = asgItem,
            Course = courseDto,
            CategoryLabel = "Assignment",
            Progress = BuildProgressSteps(asgItem, submission),
            Brief = new SubmissionBriefDto
            {
                Text = sanitizer.Sanitize(asg.Description ?? string.Empty),
                Files = resources.Select(r => new SubmissionBriefFileDto
                {
                    Id = r.Id.ToString(),
                    Name = r.Title,
                    Size = r.FileSizeBytes.HasValue ? $"{Math.Max(1, r.FileSizeBytes.Value / 1024)} KB" : null,
                    IsExternal = r.ResourceType == AttachmentType.ExternalUrl,
                }).ToList(),
            },
            Upload = new SubmissionUploadRulesDto
            {
                FileTypes = "Documents, media, archives, or code files",
                MaxFileMb = SubmissionMapper.DefaultMaxFileSizeMb,
                AllowsLink = true,
            },
        };

        if (submission != null && submission.Attempts.Count > 0)
        {
            asgDetail.Attempts = new SubmissionAttemptsSectionDto
            {
                Rows = submission.Attempts.Select(a => new SubmissionAttemptDto
                {
                    Id = a.Id.ToString(),
                    Label = $"Attempt {a.AttemptNumber}",
                    Summary = $"{a.FileName ?? a.ExternalUrl ?? "Submission"} · {a.SubmittedAt:MMM d, HH:mm} UTC",
                    Counted = a.IsCountedForGrade,
                    HasDownload = !string.IsNullOrWhiteSpace(a.FileBlobKey) || !string.IsNullOrWhiteSpace(a.ExternalUrl),
                }).ToList(),
            };
        }

        asgDetail.Feedback = BuildFeedback(submission, courseDto.Instructor);

        return asgDetail;
    }

    private static SubmissionFeedbackDto? BuildFeedback(LearnerSubmission? submission, string fallbackInstructor)
    {
        if (submission == null) return null;

        if (submission.Status == LearnerSubmissionStatus.Graded && submission.GradedAt.HasValue)
        {
            var graderName = submission.GradedByUser?.UserName ?? fallbackInstructor;
            return new SubmissionFeedbackDto
            {
                By = graderName,
                Initials = SubmissionMapper.Initials(graderName),
                GradedAt = submission.GradedAt.Value,
                AttemptLabel = $"Attempt {submission.LatestAttemptNumber}",
                Text = submission.FeedbackText ?? string.Empty,
            };
        }

        return null;
    }

    private static List<SubmissionProgressStepDto> BuildProgressSteps(SubmissionItemDto item, LearnerSubmission? sub, bool isLocked = false)
    {
        var hasSubmitted = sub != null && sub.LatestAttemptNumber > 0;
        var isGraded = sub?.Status == LearnerSubmissionStatus.Graded;

        return
        [
            new()
            {
                Label = isLocked ? "Locked" : "Open",
                Detail = isLocked && item.OpensAt.HasValue
                    ? $"Opens {item.OpensAt.Value:MMM d}"
                    : item.DueAt.HasValue
                        ? $"Due {item.DueAt.Value:MMM d}"
                        : "Available",
                State = hasSubmitted ? "done" : isLocked ? "pending" : "current",
            },
            new()
            {
                Label = "Submitted",
                Detail = hasSubmitted && sub!.LastSubmittedAt.HasValue ? $"{sub.LastSubmittedAt.Value:MMM d}" : "Waiting",
                State = isGraded ? "done" : hasSubmitted ? "current" : "pending",
            },
            new()
            {
                Label = "Graded",
                Detail = isGraded && sub!.Score.HasValue
                    ? $"{sub.Score.Value}/{item.Points}"
                    : "Pending",
                State = isGraded ? "done" : "pending",
            },
        ];
    }

    private static string GetExtension(LabRuntimeLanguage? lang) => lang switch
    {
        LabRuntimeLanguage.Python => "py",
        LabRuntimeLanguage.JavaScript => "js",
        LabRuntimeLanguage.TypeScript => "ts",
        LabRuntimeLanguage.Java => "java",
        LabRuntimeLanguage.Cpp => "cpp",
        LabRuntimeLanguage.CSharp => "cs",
        LabRuntimeLanguage.Sql => "sql",
        _ => "txt",
    };
}
