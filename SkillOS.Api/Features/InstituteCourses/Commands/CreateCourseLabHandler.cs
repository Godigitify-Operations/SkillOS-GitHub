using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Persistance;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands;

public class CreateCourseLabHandler : IRequestHandler<CreateCourseLabCommand, ErrorOr<CourseLabDetailDto>>
{
    private readonly ApplicationDbContext _db;
    private readonly IStringLocalizer _localizer;

    public CreateCourseLabHandler(ApplicationDbContext db, IStringLocalizer localizer)
    {
        _db = db;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CourseLabDetailDto>> Handle(CreateCourseLabCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _db.CourseDetails
            .Include(c => c.Modules)
                .ThenInclude(m => m.Lessons)
            .FirstOrDefaultAsync(c => !c.IsDeleted && c.Slug.ToLower() == normalizedSlug, cancellationToken);

        if (course == null)
        {
            return Error.NotFound(
                ErrorCodes.Course.NotFound,
                _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);
        }

        // Find or create the target module
        CourseCurriculumModule? targetModule = null;
        if (request.ModuleId.HasValue)
        {
            targetModule = course.Modules.FirstOrDefault(m => m.Id == request.ModuleId.Value);
        }

        if (targetModule == null)
        {
            targetModule = course.Modules.OrderBy(m => m.OrderIndex).FirstOrDefault();
            if (targetModule == null)
            {
                targetModule = new CourseCurriculumModule
                {
                    CourseId = course.Id,
                    Title = "Module 1: General Modules",
                    OrderIndex = 1,
                    CreatedAt = DateTime.UtcNow,
                };
                _db.CourseCurriculumModules.Add(targetModule);
                await _db.SaveChangesAsync(cancellationToken);
            }
        }

        // Find or create lesson
        CourseCurriculumLesson? targetLesson = null;
        if (request.LessonId.HasValue)
        {
            targetLesson = targetModule.Lessons.FirstOrDefault(l => l.Id == request.LessonId.Value);
        }

        if (targetLesson == null)
        {
            int nextOrder = targetModule.Lessons.Count + 1;
            targetLesson = new CourseCurriculumLesson
            {
                ModuleId = targetModule.Id,
                LessonNumber = $"{targetModule.OrderIndex}.{nextOrder}",
                Title = request.Title,
                LessonType = LessonType.CodingLab,
                DurationFormatted = "45 mins",
                OrderIndex = nextOrder,
                CreatedAt = DateTime.UtcNow,
            };
            _db.CourseCurriculumLessons.Add(targetLesson);
            await _db.SaveChangesAsync(cancellationToken);
        }

        // Map Category enum
        var category = request.Category?.ToLowerInvariant() switch
        {
            "practice" => LabCategory.Practice,
            "project" => LabCategory.Project,
            _ => LabCategory.Guided
        };

        // Map SubmissionType enum
        var subType = request.SubmissionType?.ToLowerInvariant() switch
        {
            "file" => LabSubmissionType.File,
            "link" => LabSubmissionType.Link,
            _ => LabSubmissionType.Code
        };

        // Map Visibility enum
        var visibility = request.Visibility?.ToLowerInvariant() switch
        {
            "draft" => ContentVisibility.Draft,
            "hidden" => ContentVisibility.Hidden,
            _ => ContentVisibility.VisibleToStudents
        };

        var existingLab = await _db.CourseLabs
            .Include(l => l.StarterFiles)
            .Include(l => l.Attachments)
            .Include(l => l.TestCases)
            .FirstOrDefaultAsync(l => l.LessonId == targetLesson.Id, cancellationToken);

        var labCode = request.LabCode.Trim();
        var codeExists = await _db.CourseLabs.AnyAsync(
            l => !l.IsDeleted && l.LabCode.ToLower() == labCode.ToLower() && (existingLab == null || l.Id != existingLab.Id),
            cancellationToken);

        if (codeExists)
        {
            return Error.Conflict(
                ErrorCodes.Course.LabCodeAlreadyExists,
                _localizer[ErrorCodes.Course.LabCodeAlreadyExists, labCode]);
        }

        CourseLab lab;
        if (existingLab != null)
        {
            lab = existingLab;
            lab.LabCode = labCode;
            lab.Title = request.Title;
            lab.ShortDescription = request.ShortDescription;
            lab.Category = category;
            lab.LabContent = request.LabContent ?? string.Empty;
            lab.SubmissionType = subType;
            lab.RuntimeLanguage = request.RuntimeLanguage;
            lab.TotalPoints = request.TotalPoints > 0 ? request.TotalPoints : 100;
            lab.PassPoints = request.PassPoints > 0 ? request.PassPoints : 70;
            lab.MaxAttempts = request.MaxAttempts;
            lab.TimeLimitMinutes = request.TimeLimitMinutes;
            lab.Visibility = visibility;
            lab.AvailableFrom = request.AvailableFrom;
            lab.AvailableUntil = request.AvailableUntil;
            lab.OrderIndex = targetLesson.OrderIndex;
            lab.UpdatedAt = DateTime.UtcNow;

            _db.LabStarterFiles.RemoveRange(lab.StarterFiles);
            _db.LabAttachments.RemoveRange(lab.Attachments);
            _db.LabTestCases.RemoveRange(lab.TestCases);
        }
        else
        {
            lab = new CourseLab
            {
                LessonId = targetLesson.Id,
                LabCode = labCode,
                Title = request.Title,
                ShortDescription = request.ShortDescription,
                Category = category,
                LabContent = request.LabContent ?? string.Empty,
                SubmissionType = subType,
                RuntimeLanguage = request.RuntimeLanguage,
                TotalPoints = request.TotalPoints > 0 ? request.TotalPoints : 100,
                PassPoints = request.PassPoints > 0 ? request.PassPoints : 70,
                MaxAttempts = request.MaxAttempts,
                TimeLimitMinutes = request.TimeLimitMinutes,
                Visibility = visibility,
                AvailableFrom = request.AvailableFrom,
                AvailableUntil = request.AvailableUntil,
                OrderIndex = targetLesson.OrderIndex,
                CreatedAt = DateTime.UtcNow,
            };
            _db.CourseLabs.Add(lab);
        }

        // Add starter files
        if (request.HasStarterCode && request.StarterFiles.Count > 0)
        {
            int order = 1;
            foreach (var sf in request.StarterFiles)
            {
                lab.StarterFiles.Add(new LabStarterFile
                {
                    FileName = sf.FileName,
                    Content = sf.Content ?? string.Empty,
                    IsReadOnly = sf.IsReadOnly,
                    OrderIndex = order++,
                    CreatedAt = DateTime.UtcNow,
                });
            }
        }

        // Add attachments
        if (request.Attachments.Count > 0)
        {
            int order = 1;
            foreach (var att in request.Attachments)
            {
                var attType = att.Type?.ToLowerInvariant() switch
                {
                    "video" => AttachmentType.Video,
                    "externalurl" or "link" => AttachmentType.ExternalUrl,
                    _ => AttachmentType.File
                };

                lab.Attachments.Add(new LabAttachment
                {
                    Title = att.Title,
                    Type = attType,
                    Url = att.Url,
                    FileSizeBytes = att.FileSizeBytes,
                    OrderIndex = order++,
                    CreatedAt = DateTime.UtcNow,
                });
            }
        }

        // Add test cases
        if (request.TestCases.Count > 0)
        {
            int order = 1;
            foreach (var tc in request.TestCases)
            {
                lab.TestCases.Add(new LabTestCase
                {
                    Title = tc.Title,
                    Input = tc.Input,
                    ExpectedOutput = tc.ExpectedOutput ?? string.Empty,
                    IsHidden = tc.IsHidden,
                    PointsWeight = tc.PointsWeight > 0 ? tc.PointsWeight : 10,
                    OrderIndex = order++,
                    CreatedAt = DateTime.UtcNow,
                });
            }
        }

        await _db.SaveChangesAsync(cancellationToken);

        var responseDto = new CourseLabDetailDto
        {
            LabId = lab.Id,
            LessonId = targetLesson.Id,
            LabCode = lab.LabCode,
            Title = lab.Title,
            ShortDescription = lab.ShortDescription,
            Category = lab.Category.ToString(),
            LabContent = lab.LabContent,
            SubmissionType = lab.SubmissionType.ToString(),
            RuntimeLanguage = lab.RuntimeLanguage,
            TotalPoints = lab.TotalPoints,
            PassPoints = lab.PassPoints,
            MaxAttempts = lab.MaxAttempts,
            TimeLimitMinutes = lab.TimeLimitMinutes,
            Visibility = lab.Visibility.ToString(),
            IsScheduled = lab.IsScheduled,
            AvailableFrom = lab.AvailableFrom,
            AvailableUntil = lab.AvailableUntil,
            HasStarterCode = lab.HasStarterCode,
            StarterFiles = lab.StarterFiles.Select(f => new LabStarterFileDto
            {
                Id = f.Id,
                FileName = f.FileName,
                Content = f.Content,
                IsReadOnly = f.IsReadOnly,
                OrderIndex = f.OrderIndex,
            }).ToList(),
            Attachments = lab.Attachments.Select(a => new LabAttachmentDto
            {
                Id = a.Id,
                Title = a.Title,
                Type = a.Type.ToString(),
                Url = a.Url,
                FileSizeBytes = a.FileSizeBytes,
                OrderIndex = a.OrderIndex,
            }).ToList(),
            TestCases = lab.TestCases.Select(tc => new LabTestCaseDto
            {
                Id = tc.Id,
                Title = tc.Title,
                Input = tc.Input,
                ExpectedOutput = tc.ExpectedOutput,
                IsHidden = tc.IsHidden,
                PointsWeight = tc.PointsWeight,
                OrderIndex = tc.OrderIndex,
            }).ToList(),
        };

        return responseDto;
    }
}
