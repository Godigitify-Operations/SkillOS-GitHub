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
using SkillOS.Api.Features.InstituteCourses.Shared;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
[RequestSizeLimit(104_857_600)] // 100 MB
public class UploadCourseMediaEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<UploadCourseMediaResponseDto>>, BadRequest<ApiErrorResponse>>>
{
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly string _privateContainer;
    private readonly string _publicContainer;

    public const long MaxFileSizeBytes = CourseMediaHelper.MaxApiUploadBytes;

    public UploadCourseMediaEndpoint(
        IBlobStorageService blobStorage,
        AppConfiguration configuration,
        IStringLocalizer localizer)
    {
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
        _publicContainer = configuration.Storage.PublicContainer;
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

        if (!CourseMediaHelper.TryGetAllowedContentType(file.FileName, out var safeContentType))
        {
            var msg = _localizer[ErrorCodes.Course.InvalidFileType].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Course.InvalidFileType, "file", msg)]));
        }

        var blobKey = CourseMediaHelper.BuildBlobKey(file.FileName);

        var isPublic = string.Equals(HttpContext.Request.Query["isPublic"], "true", StringComparison.OrdinalIgnoreCase);
        var container = isPublic ? _publicContainer : _privateContainer;

        await using var stream = file.OpenReadStream();
        await _blobStorage.UploadAsync(container, blobKey, stream, safeContentType, ct);
        var resolvedUrl = isPublic
            ? _blobStorage.GetPublicUrl(container, blobKey).ToString()
            : _blobStorage.GenerateReadSasUrl(container, blobKey).Url.ToString();

        var response = new UploadCourseMediaResponseDto
        {
            BlobKey = blobKey,
            Url = resolvedUrl,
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
