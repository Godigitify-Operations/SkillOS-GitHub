using FastEndpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Services.Storage.Interfaces;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Endpoints;

[SkillOSAccess(MenuTypes.InstituteCourses, PermissionType.Add)]
public class UploadCourseMediaEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<UploadCourseMediaResponseDto>>, BadRequest<ApiErrorResponse>>>
{
    private readonly IBlobStorageService _blobStorage;
    private readonly IWebHostEnvironment _env;

    public UploadCourseMediaEndpoint(IBlobStorageService blobStorage, IWebHostEnvironment env)
    {
        _blobStorage = blobStorage;
        _env = env;
    }

    public override void Configure()
    {
        Post("media/upload");
        Group<InstituteCoursesGroup>();
        AllowFileUploads(dontAutoBindFormData: true);
        Summary(s =>
        {
            s.Summary = "Upload media file (video, document, image) for course content";
            s.Description = "Accepts multipart/form-data with a file and returns blob key and URL.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<UploadCourseMediaResponseDto>>, BadRequest<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        if (Files.Count == 0)
        {
            return TypedResults.BadRequest(new ApiErrorResponse(System.Net.HttpStatusCode.BadRequest, "No file was uploaded."));
        }

        var file = Files[0];
        if (file.Length == 0)
        {
            return TypedResults.BadRequest(new ApiErrorResponse(System.Net.HttpStatusCode.BadRequest, "Uploaded file cannot be empty."));
        }

        var fileExt = Path.GetExtension(file.FileName).ToLowerInvariant();
        var uniqueId = Guid.NewGuid().ToString("N");
        var sanitizedOriginalName = Path.GetFileNameWithoutExtension(file.FileName)
            .Replace(" ", "_")
            .Replace("-", "_");
        
        var blobKey = $"courses/media/{uniqueId}_{sanitizedOriginalName}{fileExt}";
        string publicUrl;

        await using var stream = file.OpenReadStream();

        if (_blobStorage.IsConfigured)
        {
            var uri = await _blobStorage.UploadAsync("courses", blobKey, stream, file.ContentType, ct);
            publicUrl = uri.ToString();
        }
        else
        {
            // Local development fallback
            var webRoot = _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
            var targetDir = Path.Combine(webRoot, "uploads", "courses", "media");
            Directory.CreateDirectory(targetDir);

            var localFileName = $"{uniqueId}_{sanitizedOriginalName}{fileExt}";
            var localFilePath = Path.Combine(targetDir, localFileName);

            await using (var fileStream = new FileStream(localFilePath, FileMode.Create))
            {
                await stream.CopyToAsync(fileStream, ct);
            }

            var request = HttpContext.Request;
            var baseUrl = $"{request.Scheme}://{request.Host}";
            publicUrl = $"{baseUrl}/uploads/courses/media/{localFileName}";
        }

        var response = new UploadCourseMediaResponseDto
        {
            BlobKey = blobKey,
            Url = publicUrl,
            FileName = file.FileName,
            FileSizeBytes = file.Length,
            ContentType = file.ContentType
        };

        return TypedResults.Ok(new ApiResponse<UploadCourseMediaResponseDto>(
            System.Net.HttpStatusCode.OK,
            "Media uploaded successfully",
            response));
    }
}
