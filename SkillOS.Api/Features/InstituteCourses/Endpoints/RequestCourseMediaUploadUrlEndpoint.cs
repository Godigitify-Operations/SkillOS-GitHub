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
public class RequestCourseMediaUploadUrlEndpoint : Endpoint<
    RequestCourseMediaUploadUrlRequestDto,
    Results<Ok<ApiResponse<RequestCourseMediaUploadUrlResponseDto>>, BadRequest<ApiErrorResponse>>>
{
    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly string _privateContainer;

    public RequestCourseMediaUploadUrlEndpoint(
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
        Post("media/upload-url");
        Group<InstituteCoursesGroup>();
        Summary(s =>
        {
            s.Summary = "Generate a short-lived write SAS URL for direct course media upload";
            s.Description = "Issues a write SAS URL for direct-to-blob upload up to 100 MB.";
        });
    }

    public override Task<Results<Ok<ApiResponse<RequestCourseMediaUploadUrlResponseDto>>, BadRequest<ApiErrorResponse>>> ExecuteAsync(
        RequestCourseMediaUploadUrlRequestDto req,
        CancellationToken ct)
    {
        if (!_blobStorage.IsConfigured)
        {
            var msg = _localizer[ErrorCodes.Storage.NotConfigured].Value;
            return Task.FromResult<Results<Ok<ApiResponse<RequestCourseMediaUploadUrlResponseDto>>, BadRequest<ApiErrorResponse>>>(
                TypedResults.BadRequest(new ApiErrorResponse(
                    System.Net.HttpStatusCode.BadRequest,
                    msg,
                    [new SkillOSError(ErrorCodes.Storage.NotConfigured, msg)])));
        }

        if (string.IsNullOrWhiteSpace(req.FileName))
        {
            var msg = _localizer[ErrorCodes.Course.FileRequired].Value;
            return Task.FromResult<Results<Ok<ApiResponse<RequestCourseMediaUploadUrlResponseDto>>, BadRequest<ApiErrorResponse>>>(
                TypedResults.BadRequest(new ApiErrorResponse(
                    System.Net.HttpStatusCode.BadRequest,
                    msg,
                    [new SkillOSError(ErrorCodes.Course.FileRequired, "fileName", msg)])));
        }

        if (req.FileSizeBytes <= 0)
        {
            var msg = _localizer[ErrorCodes.Course.FileEmpty].Value;
            return Task.FromResult<Results<Ok<ApiResponse<RequestCourseMediaUploadUrlResponseDto>>, BadRequest<ApiErrorResponse>>>(
                TypedResults.BadRequest(new ApiErrorResponse(
                    System.Net.HttpStatusCode.BadRequest,
                    msg,
                    [new SkillOSError(ErrorCodes.Course.FileEmpty, "fileSizeBytes", msg)])));
        }

        if (req.FileSizeBytes > CourseMediaHelper.MaxDirectUploadBytes)
        {
            var msg = _localizer[ErrorCodes.Course.FileTooLarge].Value;
            return Task.FromResult<Results<Ok<ApiResponse<RequestCourseMediaUploadUrlResponseDto>>, BadRequest<ApiErrorResponse>>>(
                TypedResults.BadRequest(new ApiErrorResponse(
                    System.Net.HttpStatusCode.BadRequest,
                    msg,
                    [new SkillOSError(ErrorCodes.Course.FileTooLarge, "fileSizeBytes", msg)])));
        }

        if (!CourseMediaHelper.TryGetAllowedContentType(req.FileName, out var safeContentType))
        {
            var msg = _localizer[ErrorCodes.Course.InvalidFileType].Value;
            return Task.FromResult<Results<Ok<ApiResponse<RequestCourseMediaUploadUrlResponseDto>>, BadRequest<ApiErrorResponse>>>(
                TypedResults.BadRequest(new ApiErrorResponse(
                    System.Net.HttpStatusCode.BadRequest,
                    msg,
                    [new SkillOSError(ErrorCodes.Course.InvalidFileType, "fileName", msg)])));
        }

        var blobKey = CourseMediaHelper.BuildBlobKey(req.FileName);
        var sas = _blobStorage.GenerateUploadSasUrl(_privateContainer, blobKey);

        var response = new RequestCourseMediaUploadUrlResponseDto
        {
            UploadUrl = sas.Url.ToString(),
            BlobKey = blobKey,
            ContentType = safeContentType,
            ExpiresAt = sas.ExpiresAt
        };

        return Task.FromResult<Results<Ok<ApiResponse<RequestCourseMediaUploadUrlResponseDto>>, BadRequest<ApiErrorResponse>>>(
            TypedResults.Ok(new ApiResponse<RequestCourseMediaUploadUrlResponseDto>(
                System.Net.HttpStatusCode.OK,
                "Upload URL generated successfully",
                response)));
    }
}
