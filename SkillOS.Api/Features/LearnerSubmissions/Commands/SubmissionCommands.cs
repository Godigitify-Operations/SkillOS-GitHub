using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Api.Features.LearnerCourses;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Api.Features.LearnerSubmissions.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Submissions;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.JudgeBox;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.LearnerSubmissions.Commands;

public sealed class RequestAssignmentUploadUrlHandler(
    ICourseAssignmentRepository assignments,
    ICourseLabRepository labs,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config)
    : IRequestHandler<RequestAssignmentUploadUrl, ErrorOr<SubmissionUploadUrlDto>>
{
    public async Task<ErrorOr<SubmissionUploadUrlDto>> Handle(RequestAssignmentUploadUrl request, CancellationToken ct)
    {
        var prepared = await SubmissionBlobHelper.PrepareUploadAsync(
            assignments, labs, access, storage, request.WorkItemId, request.FileName, request.FileSizeBytes, ct);
        if (prepared.IsError) return prepared.Errors;

        var sas = storage.GenerateUploadSasUrl(config.Storage.PrivateContainer, prepared.Value.BlobKey);
        return new SubmissionUploadUrlDto(sas.Url.ToString(), prepared.Value.BlobKey, sas.ExpiresAt.UtcDateTime);
    }
}

public sealed class UploadSubmissionFileHandler(
    ICourseAssignmentRepository assignments,
    ICourseLabRepository labs,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config)
    : IRequestHandler<UploadSubmissionFileCommand, ErrorOr<SubmissionUploadedFileDto>>
{
    public async Task<ErrorOr<SubmissionUploadedFileDto>> Handle(UploadSubmissionFileCommand request, CancellationToken ct)
    {
        var prepared = await SubmissionBlobHelper.PrepareUploadAsync(
            assignments, labs, access, storage, request.WorkItemId, request.FileName, request.FileSizeBytes, ct);
        if (prepared.IsError) return prepared.Errors;

        await storage.UploadAsync(
            config.Storage.PrivateContainer,
            prepared.Value.BlobKey,
            request.Content,
            prepared.Value.ContentType,
            ct);

        return new SubmissionUploadedFileDto(
            prepared.Value.BlobKey,
            Path.GetFileName(request.FileName.Trim()),
            request.FileSizeBytes,
            prepared.Value.ContentType);
    }
}

internal static class SubmissionBlobHelper
{
    public static async Task<ErrorOr<(string BlobKey, string ContentType)>> PrepareUploadAsync(
        ICourseAssignmentRepository assignments,
        ICourseLabRepository labs,
        LearnerCourseAccessService access,
        IBlobStorageService storage,
        Guid workItemId,
        string fileName,
        long fileSizeBytes,
        CancellationToken ct)
    {
        var allowed = await access.ResolveAllowedCoursesAsync(ct);
        if (allowed.IsError) return allowed.Errors;

        if (!storage.IsConfigured)
            return Error.Failure(ErrorCodes.Submission.StorageUnavailable, "Submission file storage is currently unavailable.");

        if (string.IsNullOrWhiteSpace(fileName) ||
            !SubmissionMapper.TryGetAllowedContentType(fileName, out var contentType))
            return Error.Validation(ErrorCodes.Submission.InvalidFileType, "Unsupported file type for submission.");

        if (fileSizeBytes <= 0 || fileSizeBytes > SubmissionMapper.MaxUploadBytes)
            return Error.Validation(ErrorCodes.Submission.FileTooLarge, $"File size must be between 1 byte and {SubmissionMapper.DefaultMaxFileSizeMb} MB.");

        var allowedCourseIds = allowed.Value.CourseIds;
        var workItemExists = await assignments.Get()
            .AnyAsync(x =>
                x.Id == workItemId &&
                x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                x.Module != null && x.Module.IsActive &&
                allowedCourseIds.Contains(x.Module.CourseId), ct);

        if (!workItemExists)
        {
            workItemExists = await labs.Get()
                .AnyAsync(x =>
                    x.Id == workItemId &&
                    x.IsActive &&
                    x.SubmissionType == LabSubmissionType.File &&
                    x.Visibility == ContentVisibility.VisibleToStudents &&
                    x.Module != null && x.Module.IsActive &&
                    allowedCourseIds.Contains(x.Module.CourseId), ct);
        }

        if (!workItemExists)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Work item not found.");

        var blobKey = SubmissionMapper.BuildSubmissionBlobKey(
            allowed.Value.UniversityId ?? Guid.Empty, allowed.Value.LearnerId, workItemId, fileName);
        return (blobKey, contentType);
    }
    public static async Task<ErrorOr<(string BlobKey, long FileSizeBytes, string? ContentType)>> VerifyUploadedBlobAsync(
        IBlobStorageService storage,
        AppConfiguration config,
        Guid universityId,
        Guid learnerId,
        Guid workItemId,
        string rawBlobKey,
        string? fallbackContentType,
        CancellationToken ct)
    {
        if (!storage.IsConfigured)
            return Error.Failure(ErrorCodes.Submission.StorageUnavailable, "Submission file storage is currently unavailable.");

        var expectedPrefix = $"submissions/{universityId:N}/{learnerId:N}/{workItemId:N}/";
        var trimmedKey = rawBlobKey.Trim();
        if (!trimmedKey.StartsWith(expectedPrefix, StringComparison.Ordinal))
            return Error.Validation(ErrorCodes.Submission.BlobNotFound, "Uploaded submission file could not be verified.");

        var props = await storage.GetPropertiesAsync(config.Storage.PrivateContainer, trimmedKey, ct);
        if (props == null)
            return Error.Validation(ErrorCodes.Submission.BlobNotFound, "Uploaded submission file was not found in storage.");
        if (props.SizeBytes > SubmissionMapper.MaxUploadBytes)
            return Error.Validation(ErrorCodes.Submission.FileTooLarge, $"File size must not exceed {SubmissionMapper.DefaultMaxFileSizeMb} MB.");

        var contentType = string.IsNullOrWhiteSpace(props.ContentType) ? fallbackContentType : props.ContentType;
        return (trimmedKey, props.SizeBytes, contentType);
    }

    public static bool TryNormalizeHttpUrl(string? rawUrl, out string? normalizedUrl)
    {
        normalizedUrl = null;
        if (string.IsNullOrWhiteSpace(rawUrl))
            return false;
        if (!Uri.TryCreate(rawUrl.Trim(), UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp))
            return false;
        normalizedUrl = uri.ToString();
        return true;
    }
}

public sealed class SubmitAssignmentCommandHandler(
    ICourseAssignmentRepository assignments,
    ILearnerSubmissionRepository submissions,
    LearnerCourseAccessService access,
    SkillGraphCourseCompletionService skillGraphCompletion,
    IBlobStorageService storage,
    AppConfiguration config,
    UserContext user,
    ILogger<SubmitAssignmentCommandHandler> logger,
    IMediator mediator)
    : IRequestHandler<SubmitAssignmentCommand, ErrorOr<SubmissionDetailDto>>
{
    public async Task<ErrorOr<SubmissionDetailDto>> Handle(SubmitAssignmentCommand request, CancellationToken ct)
    {
        if (!request.AcademicIntegrityDeclared)
            return Error.Validation(ErrorCodes.Submission.IntegrityDeclarationRequired, "Please confirm the academic integrity declaration before submitting.");

        var hasBlob = !string.IsNullOrWhiteSpace(request.BlobKey);
        var hasUrl = !string.IsNullOrWhiteSpace(request.ExternalUrl);
        if (!hasBlob && !hasUrl)
            return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Please provide a file or a valid link to submit.");

        string? normalizedUrl = null;
        if (hasUrl && !SubmissionBlobHelper.TryNormalizeHttpUrl(request.ExternalUrl, out normalizedUrl))
            return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Please provide a valid http(s) link.");

        var assignment = await assignments.Get()
            .Include(x => x.Module)
            .FirstOrDefaultAsync(x =>
                x.Id == request.WorkItemId &&
                x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                x.Module != null && x.Module.IsActive, ct);

        if (assignment == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Assignment not found.");

        var courseAccessResult = await access.ResolveCourseAccessByCourseIdAsync(assignment.Module!.CourseId, ct);
        if (courseAccessResult.IsError) return courseAccessResult.Errors;
        var courseAccess = courseAccessResult.Value;

        string? verifiedBlobKey = null;
        string? contentType = request.ContentType;
        long? fileSize = request.FileSizeBytes;
        if (hasBlob)
        {
            var verified = await SubmissionBlobHelper.VerifyUploadedBlobAsync(
                storage, config, courseAccess.UniversityId ?? Guid.Empty, courseAccess.LearnerId,
                assignment.Id, request.BlobKey!, contentType, ct);
            if (verified.IsError) return verified.Errors;

            verifiedBlobKey = verified.Value.BlobKey;
            fileSize = verified.Value.FileSizeBytes;
            contentType = verified.Value.ContentType;
        }

        var now = DateTime.UtcNow;
        var kind = hasBlob && hasUrl ? SubmissionAttemptKind.FileAndLink
            : hasBlob ? SubmissionAttemptKind.File
            : SubmissionAttemptKind.Link;

        await using var tx = await submissions.BeginTransactionAsync(ct);
        await submissions.AcquireSubmissionLockAsync(courseAccess.LearnerId, courseAccess.ProgrammeCourseId, assignment.Id, ct);

        var submission = await submissions.GetTrackedWithAttemptsAsync(
            courseAccess.LearnerId, courseAccess.ProgrammeCourseId, courseLabId: null, courseAssignmentId: assignment.Id, ct);

        if (submission == null)
        {
            submission = new LearnerSubmission
            {
                Id = Guid.CreateVersion7(),
                LearnerId = courseAccess.LearnerId,
                ProgrammeCourseId = courseAccess.ProgrammeCourseId,
                WorkItemType = SubmissionWorkItemType.Assignment,
                CourseAssignmentId = assignment.Id,
                Status = LearnerSubmissionStatus.Submitted,
                MaxPoints = assignment.TotalPoints,
                FirstSubmittedAt = now,
                CreatedBy = user.UserId,
            };
            submissions.TrackNewSubmission(submission);
        }

        foreach (var prev in submission.Attempts.Where(a => a.IsActive && a.IsCountedForGrade))
            prev.IsCountedForGrade = false;

        var nextAttemptNumber = submission.LatestAttemptNumber + 1;
        submission.LatestAttemptNumber = nextAttemptNumber;
        submission.LastSubmittedAt = now;
        submission.Status = LearnerSubmissionStatus.Submitted;
        submission.Score = null;
        submission.FeedbackText = null;
        submission.GradedAt = null;
        submission.GradedByUserId = null;
        submission.ReviewedAttemptId = null;
        submission.ReviewVersion += 1;
        submission.UpdatedAt = now;
        submission.UpdatedBy = user.UserId;

        var attempt = new LearnerSubmissionAttempt
        {
            Id = Guid.CreateVersion7(),
            SubmissionId = submission.Id,
            AttemptNumber = nextAttemptNumber,
            Kind = kind,
            SubmittedAt = now,
            IsLate = assignment.DueDate.HasValue && now > assignment.DueDate.Value,
            AcademicIntegrityDeclared = true,
            FileBlobKey = verifiedBlobKey,
            FileName = string.IsNullOrWhiteSpace(request.FileName) ? null : Path.GetFileName(request.FileName.Trim()),
            FileSizeBytes = fileSize,
            ContentType = contentType,
            ExternalUrl = normalizedUrl,
            IsCountedForGrade = true,
            CreatedBy = user.UserId,
        };
        submissions.TrackNewAttempt(attempt);

        await submissions.SaveChangesAsync(ct);
        await submissions.CommitTransactionAsync(tx, ct);

        if (!courseAccess.ProgrammeCourseId.HasValue)
        {
            try
            {
                await skillGraphCompletion.TryRecordCompletionAndSyncSkillGraphAsync(
                    courseAccess.LearnerId, courseAccess.CourseId, ct);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(
                    ex,
                    "Failed to sync Skill Graph after assignment {AssignmentId} submission for learner {LearnerId}",
                    assignment.Id,
                    courseAccess.LearnerId);
            }
        }

        return await mediator.Send(new GetLearnerSubmissionDetail(assignment.Id), ct);
    }
}

public sealed class SubmitLabCommandHandler(
    ICourseLabRepository labs,
    ILearnerSubmissionRepository submissions,
    LearnerCourseAccessService access,
    SkillGraphCourseCompletionService skillGraphCompletion,
    IBlobStorageService storage,
    IJudgeBoxClient judgeBox,
    AppConfiguration config,
    UserContext user,
    IStringLocalizer localizer,
    ILogger<SubmitLabCommandHandler> logger,
    IMediator mediator)
    : IRequestHandler<SubmitLabCommand, ErrorOr<SubmissionDetailDto>>
{
    public async Task<ErrorOr<SubmissionDetailDto>> Handle(SubmitLabCommand request, CancellationToken ct)
    {
        if (!request.AcademicIntegrityDeclared)
            return Error.Validation(ErrorCodes.Submission.IntegrityDeclarationRequired, "Please confirm the academic integrity declaration before submitting.");

        var lab = await labs.Get()
            .Include(x => x.Module)
            .Include(x => x.TestCases.Where(t => t.IsActive).OrderBy(t => t.OrderIndex))
            .FirstOrDefaultAsync(x =>
                x.Id == request.WorkItemId &&
                x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                x.Module != null && x.Module.IsActive, ct);

        if (lab == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Lab not found.");

        var courseAccessResult = await access.ResolveCourseAccessByCourseIdAsync(lab.Module!.CourseId, ct);
        if (courseAccessResult.IsError) return courseAccessResult.Errors;
        var courseAccess = courseAccessResult.Value;

        var now = DateTime.UtcNow;
        if (lab.AvailableFrom.HasValue && now < lab.AvailableFrom.Value)
            return Error.Validation(ErrorCodes.Submission.WindowClosed, "This lab is not open yet.");

        if (lab.MaxAttempts.HasValue)
        {
            var existingAttempts = await submissions.Get()
                .AsNoTracking()
                .Where(s => s.IsActive
                    && s.LearnerId == courseAccess.LearnerId
                    && s.ProgrammeCourseId == courseAccess.ProgrammeCourseId
                    && s.CourseLabId == lab.Id)
                .Select(s => (int?)s.LatestAttemptNumber)
                .FirstOrDefaultAsync(ct) ?? 0;

            if (existingAttempts >= lab.MaxAttempts.Value)
                return Error.Validation(ErrorCodes.Submission.MaxAttemptsReached, "Maximum number of attempts reached for this lab.");
        }

        string? verifiedBlobKey = null;
        string? contentType = request.ContentType;
        long? fileSize = request.FileSizeBytes;
        string? normalizedUrl = null;
        string? sourceCode = null;
        SubmissionAttemptKind kind;

        switch (lab.SubmissionType)
        {
            case LabSubmissionType.Code:
                if (string.IsNullOrWhiteSpace(request.SourceCode))
                    return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Please enter your code before submitting.");
                if (request.SourceCode.Length > LabJudgeHelper.MaxSourceCodeLength)
                    return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Source code exceeds the maximum allowed length.");
                sourceCode = request.SourceCode;
                kind = SubmissionAttemptKind.Code;
                break;

            case LabSubmissionType.File:
                if (string.IsNullOrWhiteSpace(request.BlobKey))
                    return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Please upload a file before submitting.");
                var verified = await SubmissionBlobHelper.VerifyUploadedBlobAsync(
                    storage, config, courseAccess.UniversityId ?? Guid.Empty, courseAccess.LearnerId,
                    lab.Id, request.BlobKey, contentType, ct);
                if (verified.IsError) return verified.Errors;
                verifiedBlobKey = verified.Value.BlobKey;
                fileSize = verified.Value.FileSizeBytes;
                contentType = verified.Value.ContentType;
                kind = SubmissionAttemptKind.File;
                break;

            case LabSubmissionType.Link:
                if (!SubmissionBlobHelper.TryNormalizeHttpUrl(request.ExternalUrl, out normalizedUrl))
                    return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Please provide a valid http(s) link.");
                kind = SubmissionAttemptKind.Link;
                break;

            default:
                return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Unsupported lab submission type.");
        }

        int? testsPassed = null;
        int? testsTotal = lab.TestCases.Count > 0 ? lab.TestCases.Count : null;
        decimal? autoScore = null;
        int? executionTimeMs = null;
        string? testResultsJson = null;

        var judgeLang = kind == SubmissionAttemptKind.Code
            ? LabJudgeHelper.NormalizeLanguage(request.Language, lab.RuntimeLanguage)
            : null;

        if (kind == SubmissionAttemptKind.Code && LabJudgeHelper.ValidateLanguage(judgeLang!, lab, localizer) is { } langError)
            return langError;

        if ((lab.Category == LabCategory.Practice || lab.Category == LabCategory.Guided)
            && lab.SubmissionType == LabSubmissionType.Code
            && lab.TestCases.Count > 0
            && judgeBox.IsConfigured)
        {
            var orderedCases = lab.TestCases
                .Where(tc => tc.IsActive && !tc.IsDeleted)
                .OrderBy(tc => tc.OrderIndex)
                .ToList();

            var composedSource = lab.Category == LabCategory.Practice
                ? ContestStarterTemplates.ComposeSource(
                    lab.RunnerTemplateOverrides,
                    judgeLang!,
                    sourceCode!,
                    lab.FunctionSignature)
                : sourceCode!;

            try
            {
                var judgeResponse = await judgeBox.EvaluateAsync(
                    new JudgeBoxEvaluateRequest(
                        Language: judgeLang!,
                        SourceCode: composedSource,
                        TestCases: LabJudgeHelper.ToJudgeBoxTestCases(orderedCases, includeHidden: true),
                        SetupSql: lab.SetupSql),
                    JudgeBoxCaller.Practice,
                    ct);

                testsPassed = judgeResponse.PassedCount;
                testsTotal = judgeResponse.TotalCount;
                executionTimeMs = judgeResponse.MaxRuntimeMs;
                autoScore = judgeResponse.MaxScore > 0
                    ? Math.Round((decimal)lab.TotalPoints * judgeResponse.Score / judgeResponse.MaxScore, 2, MidpointRounding.AwayFromZero)
                    : 0m;
                testResultsJson = SubmissionMapper.SerializeTestResults(
                    LabJudgeHelper.BuildSubmissionTestResults(orderedCases, judgeResponse));
            }
            catch (JudgeBoxException ex)
            {
                logger.LogWarning(ex, "JudgeBox evaluation failed during submit for lab {LabId}.", lab.Id);
                var code = ex.IsTimeout ? ErrorCodes.CodeStudio.JudgeTimedOut : ErrorCodes.Submission.JudgeFailed;
                return Error.Failure(code, localizer[code]);
            }
        }

        await using var tx = await submissions.BeginTransactionAsync(ct);
        await submissions.AcquireSubmissionLockAsync(courseAccess.LearnerId, courseAccess.ProgrammeCourseId, lab.Id, ct);

        var submission = await submissions.GetTrackedWithAttemptsAsync(
            courseAccess.LearnerId, courseAccess.ProgrammeCourseId, courseLabId: lab.Id, courseAssignmentId: null, ct);

        var usedAttempts = submission?.LatestAttemptNumber ?? 0;
        if (lab.MaxAttempts.HasValue && usedAttempts >= lab.MaxAttempts.Value)
            return Error.Validation(ErrorCodes.Submission.MaxAttemptsReached, "Maximum number of attempts reached for this lab.");

        if (submission == null)
        {
            submission = new LearnerSubmission
            {
                Id = Guid.CreateVersion7(),
                LearnerId = courseAccess.LearnerId,
                ProgrammeCourseId = courseAccess.ProgrammeCourseId,
                WorkItemType = SubmissionWorkItemType.Lab,
                CourseLabId = lab.Id,
                Status = LearnerSubmissionStatus.Submitted,
                MaxPoints = lab.TotalPoints,
                FirstSubmittedAt = now,
                CreatedBy = user.UserId,
            };
            submissions.TrackNewSubmission(submission);
        }

        foreach (var prev in submission.Attempts.Where(a => a.IsActive && a.IsCountedForGrade))
            prev.IsCountedForGrade = false;

        var nextAttemptNumber = usedAttempts + 1;
        submission.LatestAttemptNumber = nextAttemptNumber;
        submission.LastSubmittedAt = now;
        submission.Status = LearnerSubmissionStatus.Submitted;
        submission.Score = null;
        submission.FeedbackText = null;
        submission.GradedAt = null;
        submission.GradedByUserId = null;
        submission.ReviewedAttemptId = null;
        submission.ReviewVersion += 1;
        submission.UpdatedAt = now;
        submission.UpdatedBy = user.UserId;

        var attempt = new LearnerSubmissionAttempt
        {
            Id = Guid.CreateVersion7(),
            SubmissionId = submission.Id,
            AttemptNumber = nextAttemptNumber,
            Kind = kind,
            SubmittedAt = now,
            IsLate = lab.AvailableUntil.HasValue && now > lab.AvailableUntil.Value,
            AcademicIntegrityDeclared = true,
            Language = judgeLang,
            SourceCode = sourceCode,
            FileBlobKey = verifiedBlobKey,
            FileName = string.IsNullOrWhiteSpace(request.FileName) ? null : Path.GetFileName(request.FileName.Trim()),
            FileSizeBytes = fileSize,
            ContentType = contentType,
            ExternalUrl = normalizedUrl,
            TestsPassed = testsPassed,
            TestsTotal = testsTotal,
            AutoScore = autoScore,
            ExecutionTimeMs = executionTimeMs,
            TestResultsJson = testResultsJson,
            IsCountedForGrade = true,
            CreatedBy = user.UserId,
        };
        submissions.TrackNewAttempt(attempt);

        await submissions.SaveChangesAsync(ct);
        await submissions.CommitTransactionAsync(tx, ct);

        if (!courseAccess.ProgrammeCourseId.HasValue)
        {
            try
            {
                await skillGraphCompletion.TryRecordCompletionAndSyncSkillGraphAsync(
                    courseAccess.LearnerId, courseAccess.CourseId, ct);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(
                    ex,
                    "Failed to sync Skill Graph after lab {LabId} submission for learner {LearnerId}",
                    lab.Id,
                    courseAccess.LearnerId);
            }
        }

        return await mediator.Send(new GetLearnerSubmissionDetail(lab.Id), ct);
    }
}

public sealed class DownloadSubmissionAttemptHandler(
    ILearnerSubmissionAttemptRepository attempts,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config)
    : IRequestHandler<DownloadSubmissionAttempt, ErrorOr<SubmissionMediaLinkDto>>
{
    public async Task<ErrorOr<SubmissionMediaLinkDto>> Handle(DownloadSubmissionAttempt request, CancellationToken ct)
    {
        var context = await access.ResolveAsync(ct);
        if (context.IsError) return context.Errors;

        var attempt = await attempts.Get()
            .Include(x => x.Submission)
            .FirstOrDefaultAsync(x =>
                x.Id == request.AttemptId &&
                x.IsActive &&
                x.Submission != null &&
                x.Submission.IsActive &&
                x.Submission.LearnerId == context.Value.LearnerId &&
                (x.Submission.CourseLabId == request.WorkItemId || x.Submission.CourseAssignmentId == request.WorkItemId), ct);

        if (attempt == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission attempt not found.");

        if (!string.IsNullOrWhiteSpace(attempt.FileBlobKey))
        {
            if (!storage.IsConfigured)
                return Error.Failure(ErrorCodes.Submission.StorageUnavailable, "Submission file storage is currently unavailable.");

            var sas = storage.GenerateReadSasUrl(config.Storage.PrivateContainer, attempt.FileBlobKey, attempt.FileName);
            return new SubmissionMediaLinkDto(sas.Url.ToString());
        }

        if (!string.IsNullOrWhiteSpace(attempt.ExternalUrl))
            return new SubmissionMediaLinkDto(attempt.ExternalUrl);

        return Error.NotFound(ErrorCodes.Submission.BlobNotFound, "No downloadable file or link for this attempt.");
    }
}

public sealed class DownloadSubmissionBriefFileHandler(
    ICourseLabRepository labs,
    ICourseAssignmentRepository assignments,
    ICourseResourceRepository resources,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config)
    : IRequestHandler<DownloadSubmissionBriefFile, ErrorOr<SubmissionMediaLinkDto>>
{
    public async Task<ErrorOr<SubmissionMediaLinkDto>> Handle(DownloadSubmissionBriefFile request, CancellationToken ct)
    {
        var allowedResult = await access.ResolveAllowedCoursesAsync(ct);
        if (allowedResult.IsError) return allowedResult.Errors;
        var courseIds = allowedResult.Value.CourseIds;

        if (courseIds.Count == 0)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Work item not found.");

        var lab = await labs.Get()
            .AsNoTracking()
            .Include(x => x.Module)
            .Include(x => x.Attachments.Where(a => a.IsActive))
            .FirstOrDefaultAsync(x =>
                x.Id == request.WorkItemId &&
                x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                x.Module != null && x.Module.IsActive &&
                courseIds.Contains(x.Module.CourseId), ct);

        if (lab != null)
        {
            if (lab.AvailableFrom.HasValue && DateTime.UtcNow < lab.AvailableFrom.Value)
                return Error.Validation(ErrorCodes.Submission.WindowClosed, "This lab is not open yet.");

            var attachment = lab.Attachments.FirstOrDefault(a => a.Id == request.FileId);
            if (attachment == null)
                return Error.NotFound(ErrorCodes.Submission.NotFound, "Attachment not found.");

            return ResolveBriefFileLink(attachment.Url, attachment.Type, attachment.Title);
        }

        var assignment = await assignments.Get()
            .AsNoTracking()
            .Include(x => x.Module)
            .FirstOrDefaultAsync(x =>
                x.Id == request.WorkItemId &&
                x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                x.Module != null && x.Module.IsActive &&
                courseIds.Contains(x.Module.CourseId), ct);

        if (assignment == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Work item not found.");

        var resource = await resources.Get()
            .AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.Id == request.FileId &&
                x.IsActive &&
                x.CourseId == assignment.Module!.CourseId &&
                x.ModuleId == assignment.ModuleId &&
                (!x.LectureId.HasValue || x.LectureId == assignment.LectureId), ct);

        if (resource == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Attachment not found.");

        return ResolveBriefFileLink(resource.ResourceUrl, resource.ResourceType, resource.Title);
    }

    private ErrorOr<SubmissionMediaLinkDto> ResolveBriefFileLink(string? rawUrl, AttachmentType type, string? title)
    {
        if (string.IsNullOrWhiteSpace(rawUrl))
            return Error.NotFound(ErrorCodes.Submission.BlobNotFound, "Attachment file is missing.");

        if (type == AttachmentType.ExternalUrl)
        {
            return SubmissionBlobHelper.TryNormalizeHttpUrl(rawUrl, out var normalizedUrl)
                ? new SubmissionMediaLinkDto(normalizedUrl!)
                : Error.Validation(ErrorCodes.Submission.PayloadRequired, "Invalid attachment URL.");
        }

        if (!storage.IsConfigured)
            return Error.Failure(ErrorCodes.Submission.StorageUnavailable, "File storage is currently unavailable.");

        var downloadUrl = CourseBlobUrlHelper.ResolveDownloadUrl(
            storage,
            config.Storage.PublicContainer,
            config.Storage.PrivateContainer,
            rawUrl,
            type,
            title);

        if (!string.IsNullOrWhiteSpace(downloadUrl))
            return new SubmissionMediaLinkDto(downloadUrl);

        if (Uri.TryCreate(rawUrl.Trim(), UriKind.Absolute, out var uri) &&
            (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp))
        {
            var probeHost = storage.GetPublicUrl(config.Storage.PublicContainer, "probe").Host;
            if (!string.Equals(uri.Host, probeHost, StringComparison.OrdinalIgnoreCase))
                return new SubmissionMediaLinkDto(uri.ToString());
        }

        return Error.NotFound(ErrorCodes.Submission.BlobNotFound, "Attachment file could not be resolved.");
    }
}
