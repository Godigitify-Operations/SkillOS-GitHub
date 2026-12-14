using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Api.Shared.Sanitizer;
using SkillOS.Services.Configuration;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLab;

public class CreateCourseLabHandler : IRequestHandler<CreateCourseLabCommand, ErrorOr<CourseLabDetailDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly ICourseLabRepository _labs;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _publicContainer;
    private readonly IStringLocalizer _localizer;

    public CreateCourseLabHandler(
        ICourseDetailRepository courses,
        ICourseLabRepository labs,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _labs = labs;
        _blobStorage = blobStorage;
        _publicContainer = configuration.Storage.PublicContainer;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CourseLabDetailDto>> Handle(CreateCourseLabCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _courses.Get()
            .Include(c => c.Modules)
                .ThenInclude(m => m.Labs)
            .Include(c => c.Modules)
                .ThenInclude(m => m.Lectures)
            .FirstOrDefaultAsync(c => c.Slug.ToLower() == normalizedSlug, cancellationToken);

        if (course is null)
            return Error.NotFound(ErrorCodes.Course.NotFound, _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);

        var module = course.Modules.FirstOrDefault(m => m.Id == request.ModuleId);
        if (module is null)
            return Error.NotFound(ErrorCodes.Course.ModuleNotFound, _localizer[ErrorCodes.Course.ModuleNotFound]);

        Guid? targetLectureId = null;
        if (request.LectureId.HasValue && request.LectureId.Value != Guid.Empty)
        {
            var lecture = module.Lectures.FirstOrDefault(l => l.Id == request.LectureId.Value && !l.IsDeleted);
            if (lecture is null)
                return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);
            targetLectureId = lecture.Id;
        }

        var labCode = request.LabCode.Trim();
        var loweredLabCode = labCode.ToLower();
        var labCodeExists = await _labs.ExistsAsync(l => l.LabCode.ToLower() == loweredLabCode && !l.IsDeleted, cancellationToken);
        if (labCodeExists)
            return Error.Conflict(ErrorCodes.Course.LabCodeAlreadyExists, _localizer[ErrorCodes.Course.LabCodeAlreadyExists, labCode]);

        var now = DateTime.UtcNow;
        var nextOrder = (module.Labs.Max(l => (int?)l.OrderIndex) ?? 0) + 1;

        var normalizedLanguages = request.Category == LabCategory.Practice
            ? (request.AllowedLanguages ?? [])
                .Where(l => !string.IsNullOrWhiteSpace(l))
                .Select(l => l.Trim().ToLowerInvariant())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList()
            : [];

        var submissionType = request.Category == LabCategory.Practice
            ? LabSubmissionType.Code
            : request.SubmissionType;

        var lab = new CourseLab
        {
            Id = Guid.NewGuid(),
            ModuleId = module.Id,
            LectureId = targetLectureId,
            LabCode = labCode,
            Title = request.Title.Trim(),
            ShortDescription = string.IsNullOrWhiteSpace(request.ShortDescription) ? null : request.ShortDescription.Trim(),
            Category = request.Category,
            LabContent = HtmlContentSanitizer.Sanitize(request.LabContent),
            SubmissionType = submissionType,
            RuntimeLanguage = request.RuntimeLanguage,
            AllowedLanguages = normalizedLanguages,
            SetupSql = request.Category == LabCategory.Practice && !string.IsNullOrWhiteSpace(request.SetupSql) ? request.SetupSql : null,
            TotalPoints = request.TotalPoints,
            PassPoints = request.PassPoints,
            MaxAttempts = request.MaxAttempts,
            TimeLimitMinutes = request.TimeLimitMinutes,
            Visibility = request.Visibility,
            AvailableFrom = request.AvailableFrom,
            AvailableUntil = request.AvailableUntil,
            OrderIndex = nextOrder,
            CreatedAt = now,
        };

        if (request.StarterFiles is not null)
        {
            var order = 1;
            foreach (var f in request.StarterFiles)
            {
                lab.StarterFiles.Add(new LabStarterFile
                {
                    FileName = f.FileName.Trim(),
                    Content = f.Content ?? string.Empty,
                    IsReadOnly = f.IsReadOnly,
                    OrderIndex = order++,
                    CreatedAt = now,
                });
            }
        }

        if (request.Attachments is not null)
        {
            var order = 1;
            foreach (var a in request.Attachments)
            {
                lab.Attachments.Add(new LabAttachment
                {
                    Title = a.Title.Trim(),
                    Type = a.Type,
                    Url = CourseBlobUrlHelper.StripBlobSasQuery(_blobStorage, _publicContainer, a.Url.Trim(), a.Type),
                    FileSizeBytes = a.FileSizeBytes,
                    OrderIndex = order++,
                    CreatedAt = now,
                });
            }
        }

        if (request.TestCases is not null)
        {
            var order = 1;
            foreach (var t in request.TestCases)
            {
                lab.TestCases.Add(new LabTestCase
                {
                    Title = string.IsNullOrWhiteSpace(t.Title) ? $"Test Case {order}" : t.Title.Trim(),
                    Input = t.Input ?? string.Empty,
                    ExpectedOutput = t.ExpectedOutput.Trim(),
                    IsHidden = t.IsHidden,
                    PointsWeight = t.PointsWeight,
                    OrderIndex = order++,
                    CreatedAt = now,
                });
            }
        }

        await _labs.AddAsync(lab, cancellationToken);

        return lab.Adapt<CourseLabDetailDto>();
    }
}
