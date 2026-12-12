using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.LearnerCourses;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Submissions;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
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
        var context = await access.ResolveAsync(ct);
        if (context.IsError) return context.Errors;

        if (!storage.IsConfigured)
            return Error.Failure(ErrorCodes.Submission.StorageUnavailable, "Submission file storage is currently unavailable.");

        if (string.IsNullOrWhiteSpace(fileName) ||
            !SubmissionMapper.TryGetAllowedContentType(fileName, out var contentType))
            return Error.Validation(ErrorCodes.Submission.InvalidFileType, "Unsupported file type for submission.");

        if (fileSizeBytes <= 0 || fileSizeBytes > SubmissionMapper.MaxUploadBytes)
            return Error.Validation(ErrorCodes.Submission.FileTooLarge, $"File size must be between 1 byte and {SubmissionMapper.DefaultMaxFileSizeMb} MB.");

        var allowedCourseIds = access.Courses(context.Value).Select(x => x.CourseId);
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
            context.Value.UniversityId, context.Value.LearnerId, workItemId, fileName);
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
    IBlobStorageService storage,
    AppConfiguration config,
    UserContext user,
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

        var context = await access.ResolveAsync(ct);
        if (context.IsError) return context.Errors;

        var assignment = await assignments.Get()
            .Include(x => x.Module)
            .FirstOrDefaultAsync(x =>
                x.Id == request.WorkItemId &&
                x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                x.Module != null && x.Module.IsActive, ct);

        if (assignment == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Assignment not found.");

        var mapping = await access.Courses(context.Value)
            .FirstOrDefaultAsync(x => x.CourseId == assignment.Module!.CourseId, ct);
        if (mapping == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Assignment not found in your active semester.");

        string? verifiedBlobKey = null;
        string? contentType = request.ContentType;
        long? fileSize = request.FileSizeBytes;
        if (hasBlob)
        {
            var verified = await SubmissionBlobHelper.VerifyUploadedBlobAsync(
                storage, config, context.Value.UniversityId, context.Value.LearnerId,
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
        await submissions.AcquireSubmissionLockAsync(context.Value.LearnerId, mapping.Id, assignment.Id, ct);

        var submission = await submissions.GetTrackedWithAttemptsAsync(
            context.Value.LearnerId, mapping.Id, courseLabId: null, courseAssignmentId: assignment.Id, ct);

        if (submission == null)
        {
            submission = new LearnerSubmission
            {
                Id = Guid.CreateVersion7(),
                LearnerId = context.Value.LearnerId,
                ProgrammeCourseId = mapping.Id,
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

        return await mediator.Send(new GetLearnerSubmissionDetail(assignment.Id), ct);
    }
}

public sealed class SubmitLabCommandHandler(
    ICourseLabRepository labs,
    ILearnerSubmissionRepository submissions,
    LearnerCourseAccessService access,
    IBlobStorageService storage,
    AppConfiguration config,
    UserContext user,
    IMediator mediator)
    : IRequestHandler<SubmitLabCommand, ErrorOr<SubmissionDetailDto>>
{
    public async Task<ErrorOr<SubmissionDetailDto>> Handle(SubmitLabCommand request, CancellationToken ct)
    {
        if (!request.AcademicIntegrityDeclared)
            return Error.Validation(ErrorCodes.Submission.IntegrityDeclarationRequired, "Please confirm the academic integrity declaration before submitting.");

        var context = await access.ResolveAsync(ct);
        if (context.IsError) return context.Errors;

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

        var mapping = await access.Courses(context.Value)
            .FirstOrDefaultAsync(x => x.CourseId == lab.Module!.CourseId, ct);
        if (mapping == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Lab not found in your active semester.");

        var now = DateTime.UtcNow;
        if (lab.AvailableFrom.HasValue && now < lab.AvailableFrom.Value)
            return Error.Validation(ErrorCodes.Submission.WindowClosed, "This lab is not open yet.");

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
                sourceCode = request.SourceCode;
                kind = SubmissionAttemptKind.Code;
                break;

            case LabSubmissionType.File:
                if (string.IsNullOrWhiteSpace(request.BlobKey))
                    return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Please upload a file before submitting.");
                var verified = await SubmissionBlobHelper.VerifyUploadedBlobAsync(
                    storage, config, context.Value.UniversityId, context.Value.LearnerId,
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

        await using var tx = await submissions.BeginTransactionAsync(ct);
        await submissions.AcquireSubmissionLockAsync(context.Value.LearnerId, mapping.Id, lab.Id, ct);

        var submission = await submissions.GetTrackedWithAttemptsAsync(
            context.Value.LearnerId, mapping.Id, courseLabId: lab.Id, courseAssignmentId: null, ct);

        var usedAttempts = submission?.LatestAttemptNumber ?? 0;
        if (lab.MaxAttempts.HasValue && usedAttempts >= lab.MaxAttempts.Value)
            return Error.Validation(ErrorCodes.Submission.MaxAttemptsReached, "Maximum number of attempts reached for this lab.");

        if (submission == null)
        {
            submission = new LearnerSubmission
            {
                Id = Guid.CreateVersion7(),
                LearnerId = context.Value.LearnerId,
                ProgrammeCourseId = mapping.Id,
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
            Language = kind == SubmissionAttemptKind.Code ? (request.Language ?? lab.RuntimeLanguage?.ToString()) : null,
            SourceCode = sourceCode,
            FileBlobKey = verifiedBlobKey,
            FileName = string.IsNullOrWhiteSpace(request.FileName) ? null : Path.GetFileName(request.FileName.Trim()),
            FileSizeBytes = fileSize,
            ContentType = contentType,
            ExternalUrl = normalizedUrl,
            TestsTotal = lab.TestCases.Count > 0 ? lab.TestCases.Count : null,
            IsCountedForGrade = true,
            CreatedBy = user.UserId,
        };
        submissions.TrackNewAttempt(attempt);

        await submissions.SaveChangesAsync(ct);
        await submissions.CommitTransactionAsync(tx, ct);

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
