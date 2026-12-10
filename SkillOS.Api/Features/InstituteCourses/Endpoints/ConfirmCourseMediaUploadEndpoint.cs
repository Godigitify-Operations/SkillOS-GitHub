using FastEndpoints;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Shared;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
public class ConfirmCourseMediaUploadEndpoint : Endpoint<
    ConfirmCourseMediaUploadRequestDto,
    Results<Ok<ApiResponse<UploadCourseMediaResponseDto>>, BadRequest<ApiErrorResponse>>>
{
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly string _privateContainer;

    public ConfirmCourseMediaUploadEndpoint(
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
        Post("media/confirm");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Confirm direct course media upload and issue read SAS URL";
            s.Description = "Verifies that the uploaded blob exists and is within size limits, then returns a read SAS URL.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UploadCourseMediaResponseDto>>, BadRequest<ApiErrorResponse>>> ExecuteAsync(
        ConfirmCourseMediaUploadRequestDto req,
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

        if (string.IsNullOrWhiteSpace(req.BlobKey)
            || !req.BlobKey.StartsWith(CourseMediaHelper.MediaBlobPrefix, StringComparison.Ordinal)
            || req.BlobKey.Contains("..", StringComparison.Ordinal))
        {
            var msg = _localizer[ErrorCodes.Course.FileRequired].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Course.FileRequired, "blobKey", msg)]));
        }

        var fileName = string.IsNullOrWhiteSpace(req.FileName)
            ? Path.GetFileName(req.BlobKey)
            : req.FileName;

        if (!CourseMediaHelper.TryGetAllowedContentType(req.BlobKey, out var safeContentType))
        {
            var msg = _localizer[ErrorCodes.Course.InvalidFileType].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Course.InvalidFileType, "blobKey", msg)]));
        }

        var props = await _blobStorage.GetPropertiesAsync(_privateContainer, req.BlobKey, ct);
        if (props is null || props.SizeBytes <= 0)
        {
            var msg = _localizer[ErrorCodes.Course.FileEmpty].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Course.FileEmpty, "blobKey", msg)]));
        }

        if (props.SizeBytes > CourseMediaHelper.MaxDirectUploadBytes)
        {
            await _blobStorage.DeleteAsync(_privateContainer, req.BlobKey, ct);
            var msg = _localizer[ErrorCodes.Course.FileTooLarge].Value;
            return TypedResults.BadRequest(new ApiErrorResponse(
                System.Net.HttpStatusCode.BadRequest,
                msg,
                [new SkillOSError(ErrorCodes.Course.FileTooLarge, "blobKey", msg)]));
        }

        var signedUrl = _blobStorage.GenerateReadSasUrl(_privateContainer, req.BlobKey).Url.ToString();

        var response = new UploadCourseMediaResponseDto
        {
            BlobKey = req.BlobKey,
            Url = signedUrl,
            FileName = fileName,
            FileSizeBytes = props.SizeBytes,
            ContentType = safeContentType
        };

        return TypedResults.Ok(new ApiResponse<UploadCourseMediaResponseDto>(
            System.Net.HttpStatusCode.OK,
            "Media uploaded successfully",
            response));
    }
}
