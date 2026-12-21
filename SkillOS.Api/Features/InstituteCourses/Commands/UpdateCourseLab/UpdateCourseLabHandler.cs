using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Shared.Sanitizer;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseLab;

public class UpdateCourseLabHandler : IRequestHandler<UpdateCourseLabCommand, ErrorOr<Success>>
{
    private readonly ICourseLabRepository _labs;
    private readonly ICourseCurriculumLectureRepository _lectures;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _publicContainer;
    private readonly IStringLocalizer _localizer;

    public UpdateCourseLabHandler(
        ICourseLabRepository labs,
        ICourseCurriculumLectureRepository lectures,
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _labs = labs;
        _lectures = lectures;
        _blobStorage = blobStorage;
        _publicContainer = configuration.Storage.PublicContainer;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(UpdateCourseLabCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        // Scoped to the route's course: another course's lab id is a 404.
        var lab = await _labs.GetTrackedLabWithDetailsAsync(request.LabId, normalizedSlug, cancellationToken);

        if (lab is null)
            return Error.NotFound(ErrorCodes.Course.LabNotFound, _localizer[ErrorCodes.Course.LabNotFound]);

        var labCode = request.LabCode.Trim();
        var loweredLabCode = labCode.ToLower();
        var labCodeTaken = await _labs.ExistsAsync(
            l => l.LabCode.ToLower() == loweredLabCode && l.Id != lab.Id,
            cancellationToken);
        if (labCodeTaken)
            return Error.Conflict(ErrorCodes.Course.LabCodeAlreadyExists, _localizer[ErrorCodes.Course.LabCodeAlreadyExists, labCode]);

        if (!request.LectureId.HasValue || request.LectureId.Value == Guid.Empty)
        {
            lab.LectureId = null;
        }
        else
        {
            var lectureExists = await _lectures.ExistsAsync(
                l => l.Id == request.LectureId.Value && l.ModuleId == lab.ModuleId && !l.IsDeleted,
                cancellationToken);
            if (!lectureExists)
                return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);

            lab.LectureId = request.LectureId.Value;
        }

        var (normalizedLanguages, submissionType, setupSql, functionSignature, runnerOverrides) = CourseLabHelper.NormalizeJudgeSettings(
            request.Category,
            request.SubmissionType,
            request.AllowedLanguages,
            request.SetupSql,
            request.FunctionSignature,
            request.RunnerTemplateOverrides);

        lab.LabCode = labCode;
        lab.Title = request.Title.Trim();
        lab.ShortDescription = string.IsNullOrWhiteSpace(request.ShortDescription) ? null : request.ShortDescription.Trim();
        lab.Category = request.Category;
        lab.LabContent = HtmlContentSanitizer.Sanitize(request.LabContent);
        lab.SubmissionType = submissionType;
        lab.RuntimeLanguage = request.RuntimeLanguage;
        lab.AllowedLanguages = normalizedLanguages;
        lab.SetupSql = setupSql;
        lab.FunctionSignature = functionSignature;
        lab.RunnerTemplateOverrides = runnerOverrides;
        lab.TotalPoints = request.TotalPoints;
        lab.PassPoints = request.PassPoints;
        lab.MaxAttempts = request.MaxAttempts;
        lab.TimeLimitMinutes = request.TimeLimitMinutes;
        lab.Visibility = request.Visibility;
        lab.AvailableFrom = request.AvailableFrom;
        lab.AvailableUntil = request.AvailableUntil;

        List<LabStarterFile>? starterFiles = null;
        if (request.StarterFiles is not null)
        {
            starterFiles = request.StarterFiles.Select(f => new LabStarterFile
            {
                FileName = f.FileName.Trim(),
                Content = f.Content ?? string.Empty,
                IsReadOnly = f.IsReadOnly,
            }).ToList();
        }

        List<LabAttachment>? attachments = null;
        if (request.Attachments is not null)
        {
            attachments = request.Attachments.Select(a => new LabAttachment
            {
                Title = a.Title.Trim(),
                Type = a.Type,
                Url = CourseBlobUrlHelper.StripBlobSasQuery(_blobStorage, _publicContainer, a.Url.Trim(), a.Type),
                FileSizeBytes = a.FileSizeBytes,
            }).ToList();
        }

        List<LabTestCase>? testCases = null;
        if (request.TestCases is not null)
        {
            var idx = 1;
            testCases = request.TestCases.Select(t => new LabTestCase
            {
                Title = string.IsNullOrWhiteSpace(t.Title) ? $"Test Case {idx++}" : t.Title.Trim(),
                Input = t.Input ?? string.Empty,
                ExpectedOutput = t.ExpectedOutput.Trim(),
                IsHidden = t.IsHidden,
                PointsWeight = t.PointsWeight,
            }).ToList();
        }
        else if (request.Category == LabCategory.Practice && !lab.TestCases.Any(tc => !tc.IsDeleted))
        {
            return Error.Validation(
                ErrorCodes.Course.PracticeLabTestCaseRequired,
                _localizer[ErrorCodes.Course.PracticeLabTestCaseRequired]);
        }

        await _labs.UpdateLabWithChildrenAsync(lab, starterFiles, attachments, testCases, cancellationToken);

        return Result.Success;
    }
}
