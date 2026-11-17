using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Persistance;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Queries;

public class GetCourseContentManagerDetailHandler : IRequestHandler<GetCourseContentManagerDetailQuery, ErrorOr<CourseContentManagerDetailDto>>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IStringLocalizer _localizer;

    public GetCourseContentManagerDetailHandler(
        ApplicationDbContext dbContext,
        IStringLocalizer localizer)
    {
        _dbContext = dbContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CourseContentManagerDetailDto>> Handle(
        GetCourseContentManagerDetailQuery request,
        CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _dbContext.CourseDetails
            .AsNoTracking()
            .AsSplitQuery()
            .Include(c => c.ProgrammeCourses.Where(pc => !pc.IsDeleted && pc.IsActive))
                .ThenInclude(pc => pc.Programme)
                    .ThenInclude(p => p!.FieldOfStudy)
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Lessons.Where(l => !l.IsDeleted && l.IsActive))
                    .ThenInclude(l => l.Lab)
                        .ThenInclude(lab => lab!.StarterFiles.Where(sf => !sf.IsDeleted))
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Lessons.Where(l => !l.IsDeleted && l.IsActive))
                    .ThenInclude(l => l.Lab)
                        .ThenInclude(lab => lab!.Attachments.Where(att => !att.IsDeleted))
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Lessons.Where(l => !l.IsDeleted && l.IsActive))
                    .ThenInclude(l => l.Lab)
                        .ThenInclude(lab => lab!.TestCases.Where(tc => !tc.IsDeleted))
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Lessons.Where(l => !l.IsDeleted && l.IsActive))
                    .ThenInclude(l => l.Assignments.Where(a => !a.IsDeleted && a.IsActive))
            .Include(c => c.Modules.Where(m => !m.IsDeleted && m.IsActive))
                .ThenInclude(m => m.Lessons.Where(l => !l.IsDeleted && l.IsActive))
                    .ThenInclude(l => l.Resources.Where(r => !r.IsDeleted && r.IsActive))
            .FirstOrDefaultAsync(c => !c.IsDeleted && c.Slug.ToLower() == normalizedSlug, cancellationToken);

        if (course is null)
        {
            return Error.NotFound(
                ErrorCodes.Course.NotFound,
                _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);
        }

        var programmeMapping = course.ProgrammeCourses
            .OrderBy(pc => pc.Semester)
            .ThenBy(pc => pc.DisplayOrder)
            .FirstOrDefault();

        var totalLabs = 0;
        var totalAssignments = 0;
        var totalResources = 0;

        var modulesDto = new List<ModuleContentDto>();

        foreach (var mod in course.Modules.OrderBy(m => m.OrderIndex))
        {
            var moduleDto = new ModuleContentDto
            {
                ModuleId = mod.Id,
                Title = mod.Title,
                OrderIndex = mod.OrderIndex,
            };

            var moduleTotalPoints = 0;

            foreach (var lesson in mod.Lessons.OrderBy(l => l.OrderIndex))
            {
                var lessonNumber = string.IsNullOrWhiteSpace(lesson.LessonNumber)
                    ? $"{mod.OrderIndex}.{lesson.OrderIndex}"
                    : lesson.LessonNumber;

                var lab = lesson.Lab;
                var hasLab = lab != null;

                if (hasLab)
                {
                    totalLabs++;
                    moduleTotalPoints += lab!.TotalPoints;
                }

                moduleDto.Lessons.Add(new ModuleLessonOptionDto
                {
                    LessonId = lesson.Id,
                    Title = lesson.Title,
                    LessonNumber = lessonNumber,
                    OrderIndex = lesson.OrderIndex,
                    HasLab = hasLab
                });

                // Map lesson directly from tbl_course_curriculum_lessons
                moduleDto.Labs.Add(new LessonLabItemDto
                {
                    LessonId = lesson.Id,
                    LabId = lab?.Id,
                    LabNumber = lab != null && !string.IsNullOrWhiteSpace(lab.LabCode) ? lab.LabCode : string.Empty,
                    Title = lab != null && !string.IsNullOrWhiteSpace(lab.Title) ? lab.Title : lesson.Title,
                    ShortDescription = lab?.ShortDescription,
                    Type = lab != null ? lab.Category.ToString() : lesson.LessonType.ToString(),
                    LabContent = lab?.LabContent,
                    SubmissionType = lab?.SubmissionType.ToString(),
                    RuntimeLanguage = lab?.RuntimeLanguage.ToString(),
                    Visibility = lab?.Visibility.ToString(),
                    Points = lab?.TotalPoints ?? 0,
                    SubmittedCount = 0,
                    TotalStudentsCount = 0,
                    StarterFiles = lab?.StarterFiles.Select(sf => new LabStarterFileDto
                    {
                        Id = sf.Id,
                        FileName = sf.FileName,
                        Content = sf.Content,
                        IsReadOnly = sf.IsReadOnly,
                        OrderIndex = sf.OrderIndex
                    }).ToList() ?? [],
                    Attachments = lab?.Attachments.Select(att => new LabAttachmentDto
                    {
                        Id = att.Id,
                        Title = att.Title,
                        Type = att.Type.ToString(),
                        Url = att.Url,
                        FileSizeBytes = att.FileSizeBytes,
                        OrderIndex = att.OrderIndex
                    }).ToList() ?? [],
                    TestCases = lab?.TestCases.Select(tc => new LabTestCaseDto
                    {
                        Id = tc.Id,
                        Title = tc.Title,
                        Input = tc.Input,
                        ExpectedOutput = tc.ExpectedOutput,
                        IsHidden = tc.IsHidden,
                        PointsWeight = tc.PointsWeight,
                        OrderIndex = tc.OrderIndex
                    }).ToList() ?? []
                });

                foreach (var assign in lesson.Assignments.OrderBy(a => a.OrderIndex))
                {
                    totalAssignments++;
                    moduleDto.Assignments.Add(new AssignmentItemDto
                    {
                        Id = assign.Id,
                        Title = assign.Title,
                        TotalPoints = assign.TotalPoints,
                        DueDate = assign.DueDate?.ToString("MMM dd, yyyy")
                    });
                }

                foreach (var res in lesson.Resources.OrderBy(r => r.OrderIndex))
                {
                    totalResources++;
                    moduleDto.Resources.Add(new ResourceItemDto
                    {
                        Id = res.Id,
                        Title = res.Title,
                        Type = res.ResourceType.ToString(),
                        Url = res.ResourceUrl
                    });
                }
            }

            moduleDto.TotalLabs = mod.Lessons.Count(l => l.Lab != null);
            moduleDto.TotalPoints = moduleTotalPoints;
            modulesDto.Add(moduleDto);
        }

        var totalModules = modulesDto.Count;

        return new CourseContentManagerDetailDto
        {
            CourseId = course.Id,
            Title = course.Title,
            Slug = course.Slug,
            CourseCode = programmeMapping?.CourseCode ?? string.Empty,
            DepartmentName = programmeMapping?.Programme?.FieldOfStudy?.Name ?? programmeMapping?.Programme?.Name ?? string.Empty,
            Semester = programmeMapping?.Semester ?? 1,
            IsActive = course.IsActive,
            TotalModules = totalModules,
            TotalLabs = totalLabs,
            TotalAssignments = totalAssignments,
            TotalResources = totalResources,
            CourseProgressPercentage = 0,
            CompletedModulesCount = 0,
            TotalSubmissions = 0,
            GradedSubmissions = 0,
            PendingReviewSubmissions = 0,
            NeedsAttentionSubmissions = 0,
            Modules = modulesDto
        };
    }
}

