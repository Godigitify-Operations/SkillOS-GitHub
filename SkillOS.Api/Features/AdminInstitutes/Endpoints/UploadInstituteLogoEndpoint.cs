using FastEndpoints;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.AdminInstitutes.Endpoints;

/// <summary>
/// Stores an institute logo in the public container and returns its URL, which the create/edit form
/// then saves as <c>LogoUrl</c>. Its own endpoint rather than the course media upload, which is gated
/// by the Courses menu — a super admin onboarding institutes shouldn't need that grant.
/// Both forms upload here, so either grant is enough: the attributes are OR-ed.
/// SVG is deliberately not accepted. The file lands in the public container, where an SVG opened
/// directly runs any script it carries.
/// </summary>
[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.Add)]
[SkillOSAccess(MenuTypes.ManageInstitutes, PermissionType.Edit)]
[RequestSizeLimit(MaxBytes + 64 * 1024)]
public sealed class UploadInstituteLogoEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<InstituteLogoUploadDto>>, BadRequest<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public const long MaxBytes = 2 * 1024 * 1024;

    private static readonly Dictionary<string, string> AllowedTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".png"] = "image/png",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".webp"] = "image/webp",
    };

    private readonly IBlobStorageService _blobStorage;
    private readonly IStringLocalizer _localizer;
    private readonly string _publicContainer;

    public UploadInstituteLogoEndpoint(IBlobStorageService blobStorage, AppConfiguration configuration, IStringLocalizer localizer)
    {
        _blobStorage = blobStorage;
        _localizer = localizer;
        _publicContainer = configuration.Storage.PublicContainer;
    }

    public override void Configure()
    {
        Post("logo");
        Group<AdminInstitutesGroup>();
        AllowFileUploads(dontAutoBindFormData: true);
        Summary(s =>
        {
            s.Summary = "Upload an institute logo";
            s.Description = "multipart/form-data with one PNG, JPG or WebP file up to 2 MB. Returns the public URL to save as the institute's logoUrl.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstituteLogoUploadDto>>, BadRequest<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        if (!_blobStorage.IsConfigured)
        {
            return Fail(ErrorCodes.Storage.NotConfigured);
        }

        if (Files.Count == 0 || Files[0].Length == 0)
        {
            return Fail(ErrorCodes.Course.FileRequired);
        }

        var file = Files[0];
        if (file.Length > MaxBytes)
        {
            return Fail(ErrorCodes.Institute.LogoTooLarge);
        }

        var extension = Path.GetExtension(file.FileName);
        if (!AllowedTypes.TryGetValue(extension, out var contentType))
        {
            return Fail(ErrorCodes.Institute.LogoInvalidType);
        }

        var blobKey = $"institutes/logos/{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
        await using (var stream = file.OpenReadStream())
        {
            await _blobStorage.UploadAsync(_publicContainer, blobKey, stream, contentType, ct);
        }

        var url = _blobStorage.GetPublicUrl(_publicContainer, blobKey).ToString();
        return TypedResults.Ok(new ApiResponse<InstituteLogoUploadDto>(
            System.Net.HttpStatusCode.OK, "Logo uploaded", new InstituteLogoUploadDto(url)));
    }

    private BadRequest<ApiErrorResponse> Fail(string code)
    {
        var message = _localizer[code].Value;
        return TypedResults.BadRequest(new ApiErrorResponse(
            System.Net.HttpStatusCode.BadRequest,
            message,
            [new SkillOSError(code, "file", message)]));
    }
}
