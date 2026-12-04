using FastEndpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
[RequestSizeLimit(104_857_600)] // 100 MB
public class UploadCourseMediaEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<UploadCourseMediaResponseDto>>, BadRequest<ApiErrorResponse>>>
{
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly string _privateContainer;

    public const long MaxFileSizeBytes = 100 * 1024 * 1024; // 100 MB
    private static readonly Dictionary<string, string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".pdf"] = "application/pdf",
        [".doc"] = "application/msword",
        [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        [".ppt"] = "application/vnd.ms-powerpoint",
        [".pptx"] = "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        [".txt"] = "text/plain",
        [".zip"] = "application/zip",
        [".mp4"] = "video/mp4",
        [".webm"] = "video/webm",
        [".mov"] = "video/quicktime",
        [".mkv"] = "video/x-matroska",
        [".png"] = "image/png",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg"
    };

    public UploadCourseMediaEndpoint(
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _localizer = localizer;
    }

    public override void Configure()
    {
        Post("media/upload");
        Group<InstituteCoursesGroup>();
        AllowFileUploads(dontAutoBindFormData: true);
        Summary(s =>
        {
            s.Summary = "Upload media file (video, document, image) for course content";
            s.Description = "Accepts multipart/form-data with a file up to 100 MB and returns blob key and URL.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UploadCourseMediaResponseDto>>, BadRequest<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        if (!_blobStorage.IsConfigured)
        {
            var msg = _localizer[ErrorCodes.Storage.NotConfigured].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Storage.NotConfigured, msg)]));
        }

        if (Files.Count == 0)
        {
            var msg = _localizer[ErrorCodes.Course.FileRequired].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Course.FileRequired, "file", msg)]));
        }

        var file = Files[0];
        if (file.Length == 0)
        {
            var msg = _localizer[ErrorCodes.Course.FileEmpty].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Course.FileEmpty, "file", msg)]));
        }

        if (file.Length > MaxFileSizeBytes)
        {
            var msg = _localizer[ErrorCodes.Course.FileTooLarge].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Course.FileTooLarge, "file", msg)]));
        }

        var fileExt = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedContentTypes.TryGetValue(fileExt, out var safeContentType))
        {
            var msg = _localizer[ErrorCodes.Course.InvalidFileType].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Course.InvalidFileType, "file", msg)]));
        }

        var uniqueId = Guid.NewGuid().ToString("N");
        var sanitizedOriginalName = Path.GetFileNameWithoutExtension(file.FileName)
            .Replace(" ", "_")
            .Replace("-", "_");
        
        var blobKey = $"courses/media/{uniqueId}_{sanitizedOriginalName}{fileExt}";

        await using var stream = file.OpenReadStream();
        await _blobStorage.UploadAsync(_privateContainer, blobKey, stream, safeContentType, ct);
        var signedUrl = _blobStorage.GenerateReadSasUrl(_privateContainer, blobKey).Url.ToString();

        var response = new UploadCourseMediaResponseDto
        {
            BlobKey = blobKey,
            Url = signedUrl,
            FileName = file.FileName,
            FileSizeBytes = file.Length,
            ContentType = safeContentType
        };

        return TypedResults.Ok(new ApiResponse<UploadCourseMediaResponseDto>(
            System.Net.HttpStatusCode.OK,
            "Media uploaded successfully",
            response));
    }
}
